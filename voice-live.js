(() => {
  "use strict";

  class NexaGeminiLiveVoice {
    constructor(options = {}) {
      this.getAuthToken = options.getAuthToken;
      this.onStatus = options.onStatus || (() => {});
      this.onUserTranscript = options.onUserTranscript || (() => {});
      this.onAssistantTranscript = options.onAssistantTranscript || (() => {});
      this.history = Array.isArray(options.history) ? options.history.slice(-10) : [];
      this.voiceName = ["Puck", "Achird", "Aoede", "Achernar"].includes(options.voiceName) ? options.voiceName : "Aoede";
      this.model = "models/gemini-3.8-live";
      this.socket = null;
      this.stream = null;
      this.captureContext = null;
      this.playbackContext = null;
      this.captureSource = null;
      this.captureNode = null;
      this.playbackNode = null;
      this.gainNode = null;
      this.connected = false;
      this.ready = false;
      this.muted = false;
      this.closed = false;
      this.pendingInput = "";
      this.pendingOutput = "";
      this.startTimeout = null;
    }

    status(title, message, active = false) {
      this.onStatus(title, message, active);
    }

    async start() {
      if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode || !window.WebSocket) {
        throw new Error("This browser does not support live microphone audio. Please open NexaGPT in an updated Chrome browser.");
      }
      this.status("Preparing voice", "Waking the phone speaker and microphone…", true);
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      // Resume audio contexts immediately inside the tap gesture; Android Chrome can block later playback.
      this.captureContext = new AudioContextClass({ sampleRate: 16000 });
      this.playbackContext = new AudioContextClass({ sampleRate: 24000 });
      await Promise.all([this.captureContext.resume(), this.playbackContext.resume()]);

      this.status("Preparing voice", "Allow microphone access when your phone asks.", true);
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      await Promise.all([
        this.captureContext.audioWorklet.addModule("/audio-processors/capture.worklet.js"),
        this.playbackContext.audioWorklet.addModule("/audio-processors/playback.worklet.js")
      ]);
      if (this.captureContext.state === "suspended") await this.captureContext.resume();
      if (this.playbackContext.state === "suspended") await this.playbackContext.resume();

      this.captureSource = this.captureContext.createMediaStreamSource(this.stream);
      this.captureNode = new AudioWorkletNode(this.captureContext, "audio-capture-processor");
      this.captureNode.port.onmessage = event => {
        if (!this.connected || !this.ready || this.muted || this.closed || event.data?.type !== "audio") return;
        const samples = event.data.data;
        const pcm = new Int16Array(samples.length);
        for (let i = 0; i < samples.length; i++) {
          const sample = Math.max(-1, Math.min(1, samples[i]));
          pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
        }
        this.send({
          realtimeInput: {
            audio: {
              mimeType: "audio/pcm;rate=16000",
              data: this.arrayBufferToBase64(pcm.buffer)
            }
          }
        });
      };
      this.captureSource.connect(this.captureNode);

      this.playbackNode = new AudioWorkletNode(this.playbackContext, "pcm-processor");
      this.gainNode = this.playbackContext.createGain();
      this.gainNode.gain.value = 1;
      this.playbackNode.connect(this.gainNode);
      this.gainNode.connect(this.playbackContext.destination);

      this.status("Connecting to Gemini", "Securely opening your live voice session…", true);
      const authToken = await this.getAuthToken();
      const response = await fetch("/api/live-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + authToken
        },
        body: "{}"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success || !data.token) {
        throw new Error(data.error || "Google could not create a secure voice session.");
      }

      await this.connectSocket(data.token);
    }

    connectSocket(token) {
      return new Promise((resolve, reject) => {
        const url = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=" + encodeURIComponent(token);
        this.socket = new WebSocket(url);
        let settled = false;
        this.startTimeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error("Gemini Live took too long to connect. Please try again."));
            this.close();
          }
        }, 25000);

        this.socket.onopen = () => {
          this.connected = true;
          const historyText = this.history.map(item =>
            (item.role === "assistant" ? "NexaGPT" : "User") + ": " + String(item.content || "").slice(0, 700)
          ).join("\n");
          const instructions = [
            "You are NexaGPT, a warm, natural, helpful AI companion.",
            "Talk like a friendly, thoughtful person, not like a formal machine. Be kind, relaxed, clear, and honest.",
            "Understand the user's meaning even when their grammar, spelling, accent, or pronunciation is imperfect. Ask a brief clarifying question when you truly cannot understand.",
            "Respond in the language the user speaks when possible. The user may speak English, Nigerian English, or another language.",
            "Keep ordinary spoken answers conversational and reasonably concise. Explain patiently when asked to teach.",
            "The user can interrupt you. Stop immediately when interrupted and listen to the new request.",
            "Never claim you built, changed, searched, sent, paid for, or published something unless a connected NexaGPT tool actually completed it.",
            "You are currently the live conversation companion. For tasks requiring NexaGPT's specialist builders or account actions, explain that the user can continue that task in the main chat.",
            historyText ? "Recent chat context:\n" + historyText : ""
          ].filter(Boolean).join("\n\n");
          this.send({
            setup: {
              model: this.model,
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: this.voiceName }
                  }
                }
              },
              systemInstruction: { parts: [{ text: instructions }] },
              inputAudioTranscription: {},
              outputAudioTranscription: {}
            }
          });
        };

        this.socket.onmessage = async event => {
          let raw = event.data;
          if (raw instanceof Blob) raw = await raw.text();
          if (raw instanceof ArrayBuffer) raw = new TextDecoder().decode(raw);
          let message;
          try { message = JSON.parse(raw); } catch { return; }

          if (message.setupComplete) {
            this.ready = true;
            if (this.startTimeout) clearTimeout(this.startTimeout);
            this.startTimeout = null;
            this.status("I'm listening", "Talk naturally. You can interrupt me whenever you like.", true);
            this.send({
              clientContent: {
                turns: [{ role: "user", parts: [{ text: "Please greet me warmly as NexaGPT and then listen for what I want to talk about." }] }],
                turnComplete: true
              }
            });
            if (!settled) { settled = true; resolve(); }
            return;
          }

          if (message.error) {
            const detail = String(message.error.message || message.error.status || "Google rejected the live session.");
            console.error("NexaGPT Gemini Live provider error:", message.error);
            this.status("Voice connection failed", detail);
            if (!settled) { settled = true; clearTimeout(this.startTimeout); reject(new Error(detail)); }
            this.close();
            return;
          }
          const serverContent = message.serverContent || {};
          const parts = serverContent.modelTurn?.parts || [];
          for (const part of parts) {
            if (part.inlineData?.data) this.playAudio(part.inlineData.data, part.inlineData.mimeType);
          }

          if (serverContent.inputTranscription?.text) {
            this.pendingInput += serverContent.inputTranscription.text;
            if (serverContent.inputTranscription.finished) this.flushTranscript("user");
          }
          if (serverContent.outputTranscription?.text) {
            this.pendingOutput += serverContent.outputTranscription.text;
            if (serverContent.outputTranscription.finished) this.flushTranscript("assistant");
          }
          if (serverContent.interrupted) {
            this.interruptPlayback();
            this.status("I'm listening", "Go ahead. I'm listening to you.", true);
          }
          if (serverContent.turnComplete) {
            this.flushTranscript("user");
            this.flushTranscript("assistant");
            this.status("I'm listening", "Your turn. What would you like to talk about?", true);
          }
        };

        this.socket.onerror = () => {
          if (!settled) {
            settled = true;
            clearTimeout(this.startTimeout);
            reject(new Error("Gemini Live could not connect. Check your internet connection and try again."));
          }
          this.status("Connection problem", "Gemini Live could not connect. Please try again.");
        };
        this.socket.onclose = event => {
          this.connected = false;
          this.ready = false;
          if (!settled) {
            settled = true;
            clearTimeout(this.startTimeout);
            reject(new Error(event.reason || "Gemini Live closed the connection before it was ready."));
          }
          if (!this.closed) {
            const detail = event.reason
              ? "Google closed the voice session (" + event.code + "): " + event.reason
              : "Google closed the voice session (code " + event.code + ").";
            console.error("NexaGPT Gemini Live WebSocket closed:", { code: event.code, reason: event.reason });
            this.status("Voice disconnected", detail);
          }
        };
      });
    }

    send(message) {
      if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
    }

    flushTranscript(role) {
      const text = (role === "user" ? this.pendingInput : this.pendingOutput).replace(/\s+/g, " ").trim();
      if (!text) return;
      if (role === "user") this.pendingInput = "";
      else this.pendingOutput = "";
      if (role === "user") this.onUserTranscript(text);
      else this.onAssistantTranscript(text);
    }

    playAudio(base64, mimeType = "audio/pcm;rate=24000") {
      if (!String(mimeType).includes("rate=24000")) console.warn("NexaGPT received unexpected audio format:", mimeType);
      if (!this.playbackNode || !this.playbackContext) return;
      if (this.playbackContext.state === "suspended") this.playbackContext.resume().catch(() => {});
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const pcm = new Int16Array(bytes.buffer);
      const floats = new Float32Array(pcm.length);
      for (let i = 0; i < pcm.length; i++) floats[i] = pcm[i] / 32768;
      this.playbackNode.port.postMessage(floats);
      this.status("NexaGPT is speaking", "You can interrupt me at any time.", true);
    }

    interruptPlayback() {
      this.playbackNode?.port.postMessage("interrupt");
    }

    arrayBufferToBase64(buffer) {
      const bytes = new Uint8Array(buffer);
      let binary = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
      }
      return btoa(binary);
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.stream) this.stream.getAudioTracks().forEach(track => { track.enabled = !this.muted; });
      this.status(this.muted ? "Microphone muted" : "I'm listening", this.muted ? "Tap Unmute when you want to speak." : "Speak naturally. I'm listening.", !this.muted);
    }

    close() {
      this.closed = true;
      this.connected = false;
      this.ready = false;
      if (this.startTimeout) clearTimeout(this.startTimeout);
      this.startTimeout = null;
      try { this.socket?.close(1000, "Voice session ended"); } catch {}
      this.socket = null;
      try { this.captureSource?.disconnect(); } catch {}
      try { this.captureNode?.disconnect(); } catch {}
      try { this.playbackNode?.disconnect(); } catch {}
      try { this.gainNode?.disconnect(); } catch {}
      this.stream?.getTracks().forEach(track => track.stop());
      this.stream = null;
      this.captureContext?.close().catch(() => {});
      this.playbackContext?.close().catch(() => {});
      this.captureContext = null;
      this.playbackContext = null;
      this.captureSource = null;
      this.captureNode = null;
      this.playbackNode = null;
      this.gainNode = null;
    }
  }

  window.NexaGeminiLiveVoice = NexaGeminiLiveVoice;
})();
