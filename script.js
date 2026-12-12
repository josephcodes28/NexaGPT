(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const STORE = "nexagpt_conversations_v3";
  const OLD_STORE = "nexagpt_conversations_v2";

  function loadConversations() {
    try {
      const current = JSON.parse(localStorage.getItem(STORE) || "null");
      if (Array.isArray(current)) return current;
      const old = JSON.parse(localStorage.getItem(OLD_STORE) || "[]");
      return Array.isArray(old) ? old.map(item => ({ ...item, pinned: !!item.pinned })) : [];
    } catch {
      return [];
    }
  }

  let conversations = loadConversations();
  let activeId = conversations[0]?.id || crypto.randomUUID();
  let attachments = [];
  let busy = false;
  let navigationStack = [];
  let ignorePop = false;

  const messagesEl = $("#chatMessages");
  const input = $("#brainInput");
  const send = $("#sendBtn");
  const sidebar = $("#sidebar");
  const scrim = $("#sidebarScrim");
  let authMode = "signup";
  let authStep = "credentials";
  let currentUser = null;
  let pendingPassword = "";

  function authClient() {
    if (!window.NexaAuth?.adapter) throw new Error("The sign-in service has not loaded. Refresh and try again.");
    return window.NexaAuth.adapter;
  }

  function ensureOtpField() {
    let wrap = $("#authOtpWrap");
    if (wrap) return wrap;
    wrap = document.createElement("label");
    wrap.id = "authOtpWrap";
    wrap.hidden = true;
    wrap.textContent = "Email verification code";
    const input = document.createElement("input");
    input.id = "authOtp";
    input.name = "otp";
    input.type = "text";
    input.inputMode = "numeric";
    input.autocomplete = "one-time-code";
    input.pattern = "[0-9]{6}";
    input.maxLength = 6;
    input.placeholder = "Enter the 6-digit code";
    input.required = true;
    wrap.appendChild(input);
    $("#authPassword").closest("label").after(wrap);
    return wrap;
  }

  function showAuth(mode = "signup") {
    authMode = mode;
    authStep = "credentials";
    const backdrop = $("#authBackdrop");
    if (!backdrop) return;
    backdrop.hidden = false;
    ensureOtpField().hidden = true;
    $("#authOtp").required = false;
    $("#authNameWrap").hidden = mode !== "signup";
    $("#authEmail").readOnly = false;
    $("#authPassword").closest("label").hidden = false;
    $("#authTitle").textContent = mode === "signup" ? "Create your account" : "Welcome back";
    $("#authCopy").textContent = mode === "signup" ? "Create a NexaGPT account to keep your workspace private." : "Sign in to continue to your NexaGPT workspace.";
    $("#authPassword").autocomplete = mode === "signup" ? "new-password" : "current-password";
    $("#authSubmit").textContent = mode === "signup" ? "Create account" : "Sign in";
    $("#authSwitchText").textContent = mode === "signup" ? "Already have an account?" : "New to NexaGPT?";
    $("#authSwitch").textContent = mode === "signup" ? "Sign in" : "Create account";
    $("#authSwitch").hidden = false;
    $("#authSwitchText").hidden = false;
    $("#authError").textContent = "";
  }

  function showVerificationStep(email) {
    authStep = "verify";
    $("#authTitle").textContent = "Verify your email";
    $("#authCopy").textContent = "We sent a 6-digit verification code to " + email + ". Enter it below to activate your NexaGPT account.";
    $("#authNameWrap").hidden = true;
    $("#authPassword").closest("label").hidden = true;
    $("#authEmail").readOnly = true;
    $("#authOtpWrap").hidden = false;
    $("#authOtp").required = true;
    $("#authOtp").value = "";
    $("#authSubmit").textContent = "Verify email";
    $("#authSwitch").hidden = true;
    $("#authSwitchText").hidden = true;
    $("#authError").textContent = "";
    $("#authOtp").focus();
  }

  function hideAuth() { $("#authBackdrop").hidden = true; }

  async function refreshAuthState() {
    try {
      const session = await authClient().getSession();
      currentUser = session?.data?.user || session?.data?.session?.user || null;
    } catch (error) {
      console.warn("Could not restore NexaGPT session:", error);
      currentUser = null;
    }
    $("#accountButton").textContent = currentUser ? "Account · Sign out" : "Sign in";
  }

  async function accessToken() {
    if (!currentUser) await refreshAuthState();
    if (!currentUser) { showAuth("signup"); throw new Error("Please sign in or create an account first."); }
    const token = await window.NexaAuth.getJWTToken();
    if (!token) { currentUser = null; $("#accountButton").textContent = "Sign in"; showAuth("signin"); throw new Error("Your session has expired. Please sign in again."); }
    return token;
  }

  $("#authSwitch").addEventListener("click", () => showAuth(authMode === "signup" ? "signin" : "signup"));
  $("#authClose").addEventListener("click", hideAuth);
  $("#authBackdrop").addEventListener("click", event => { if (event.target.id === "authBackdrop") hideAuth(); });
  $("#accountButton").addEventListener("click", async () => {
    await refreshAuthState();
    if (!currentUser) return showAuth("signin");
    try { await authClient().signOut(); currentUser = null; $("#accountButton").textContent = "Sign in"; toast("You have signed out."); }
    catch (error) { toast(error.message || "Could not sign out."); }
  });
  $("#authForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = $("#authSubmit");
    const email = $("#authEmail").value.trim();
    const password = $("#authPassword").value;
    const name = $("#authName").value.trim();
    $("#authError").textContent = "";
    button.disabled = true;
    button.textContent = authStep === "verify" ? "Verifying…" : (authMode === "signup" ? "Creating account…" : "Signing in…");
    try {
      const client = authClient();
      if (authStep === "verify") {
        const otp = $("#authOtp").value.trim();
        if (!/^[0-9]{6}$/.test(otp)) throw new Error("Enter the 6-digit code from your Neon Auth email.");
        const verification = await client.emailOtp.verifyEmail({ email, otp });
        if (verification?.error) throw new Error(verification.error.message || "The verification code could not be accepted.");
        await refreshAuthState();
        if (!currentUser && pendingPassword) {
          const login = await client.signIn.email({ email, password: pendingPassword });
          if (login?.error) throw new Error(login.error.message || "Your email is verified. Please sign in with your password.");
          await refreshAuthState();
        }
        if (!currentUser) throw new Error("Your email was verified, but no active session was returned. Please sign in.");
        pendingPassword = "";
        hideAuth();
        toast("Your email is verified. Welcome to NexaGPT!");
        return;
      }

      let result;
      if (authMode === "signup") {
        pendingPassword = password;
        result = await client.signUp.email({ email, password, name: name || email.split("@")[0] });
        if (result?.error) throw new Error(result.error.message || "Account creation failed.");
        await refreshAuthState();
        if (currentUser) {
          pendingPassword = "";
          hideAuth();
          toast("Your NexaGPT account is ready.");
          return;
        }
        showVerificationStep(email);
        return;
      }

      result = await client.signIn.email({ email, password });
      if (result?.error) {
        const message = result.error.message || "Sign-in failed.";
        if (/email.*not verified|verify.*email/i.test(message) && client.emailOtp?.sendVerificationOtp) {
          pendingPassword = password;
          const sent = await client.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
          if (sent?.error) throw new Error(sent.error.message || message);
          showVerificationStep(email);
          return;
        }
        throw new Error(message);
      }
      await refreshAuthState();
      if (!currentUser) throw new Error("Sign-in did not return an active session. Please try again.");
      hideAuth();
      toast("You are signed in.");
    } catch (error) {
      $("#authError").textContent = error?.message || "Could not complete authentication.";
    } finally {
      button.disabled = false;
      button.textContent = authStep === "verify" ? "Verify email" : (authMode === "signup" ? "Create account" : "Sign in");
    }
  });

  function persist() {
    localStorage.setItem(STORE, JSON.stringify(conversations));
    renderHistory();
  }

  function active() {
    let conversation = conversations.find(item => item.id === activeId);
    if (!conversation) {
      conversation = { id: activeId, title: "New conversation", messages: [], updated: Date.now(), pinned: false };
      conversations.unshift(conversation);
    }
    return conversation;
  }

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function toast(message) {
    const element = $("#toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("show");
    setTimeout(() => element.classList.remove("show"), 2400);
  }

  function renderHistory() {
    const query = ($("#searchChats")?.value || "").toLowerCase();
    const list = $("#historyList");
    if (!list) return;

    const filtered = conversations
      .filter(item => (item.title || "New conversation").toLowerCase().includes(query))
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (b.updated || 0) - (a.updated || 0))
      .slice(0, 60);

    list.innerHTML = filtered.map(item => `
      <div class="history-row ${item.id === activeId ? "active" : ""}" data-row="${esc(item.id)}">
        <button class="history-item ${item.id === activeId ? "active" : ""}" data-open="${esc(item.id)}" type="button">
          ${item.pinned ? "📌 " : ""}${esc(item.title || "New conversation")}
        </button>
        <button class="history-more" data-menu="${esc(item.id)}" type="button" aria-label="Conversation actions">⋯</button>
      </div>`).join("");

    $("#chatCount").textContent = conversations.length;
  }

  function render() {
    const conversation = active();
    messagesEl.innerHTML = "";

    if (!conversation.messages.length) {
      const welcome = $("#welcome");
      if (welcome) {
        messagesEl.innerHTML = welcome.outerHTML;
        wireSuggestions();
      }
      renderHistory();
      return;
    }

    conversation.messages.forEach(message => {
      const element = document.createElement("article");
      element.className = "message " + (message.role === "user" ? "user" : "assistant");
      element.innerHTML = `
        <div class="message-avatar">${message.role === "user" ? "Y" : "N"}</div>
        <div class="message-body">
          <div class="message-role">${message.role === "user" ? "You" : "NexaGPT"}</div>
          <div class="message-text">${esc(message.content)}</div>
          <div class="message-extra"></div>
        </div>`;
      messagesEl.appendChild(element);

      const extra = element.querySelector(".message-extra");
      if (message.concepts?.length) renderConcepts(extra, message.concepts, message.originalPrompt || "");
      if (message.artifact) renderArtifact(extra, message.artifact);
      if (message.images) renderResearchImages(extra, message.images);
      if (message.sources) renderSources(extra, message.sources);
    });

    scrollBottom();
    renderHistory();
  }

  function wireSuggestions() {
    messagesEl.querySelectorAll("[data-prompt]").forEach(button => {
      button.addEventListener("click", () => {
        input.value = button.dataset.prompt;
        sendMessage();
      });
    });
  }

  function scrollBottom() {
    const area = $("#chatScrollArea");
    if (area) area.scrollTop = area.scrollHeight;
  }

  function add(role, content, extra = {}) {
    const conversation = active();
    conversation.messages.push({ role, content, ...extra });
    conversation.updated = Date.now();

    if (conversation.title === "New conversation" && role === "user") {
      conversation.title = content.slice(0, 42) || "New conversation";
    }
    persist();
    render();
    if (voiceMode) renderVoiceTranscript();
  }

  function renderConcepts(host, concepts, originalPrompt) {
    if (window.NexaProjectRenderer?.mountConcepts) {
      window.NexaProjectRenderer.mountConcepts(host, concepts, { originalPrompt });
      host.addEventListener("nexa:concept-selected", event => {
        sendSelection(originalPrompt, event.detail.concept);
      });
      return;
    }

    const grid = document.createElement("div");
    grid.className = "concept-grid";
    concepts.forEach((concept, index) => {
      const card = document.createElement("article");
      card.className = "concept-card";
      card.innerHTML = `<span class="concept-number">CONCEPT ${index + 1}</span><strong>${esc(concept.title)}</strong><p>${esc(concept.description)}</p><button class="primary-btn" type="button">Choose this design</button>`;
      card.querySelector("button").onclick = () => sendSelection(originalPrompt, concept);
      grid.appendChild(card);
    });
    host.appendChild(grid);
  }

  function renderSources(host, sources) {
    if (!Array.isArray(sources) || !sources.length) return;
    const section = document.createElement("section");
    section.className = "research-sources";
    const heading = document.createElement("strong");
    heading.textContent = "Research sources";
    section.appendChild(heading);
    const list = document.createElement("ol");
    sources.slice(0, 8).forEach(source => {
      let url;
      try {
        url = new URL(source.url);
        if (!["https:", "http:"].includes(url.protocol)) return;
      } catch {
        return;
      }
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "[" + source.id + "] " + (source.title || source.source || url.hostname);
      item.appendChild(link);
      list.appendChild(item);
    });
    if (list.children.length) {
      section.appendChild(list);
      host.appendChild(section);
    }
  }

  function renderResearchImages(host, images) {
    if (!Array.isArray(images) || !images.length) return;
    const valid = images.slice(0, 12).filter(item => {
      try { return new URL(item.url).protocol === "https:"; } catch { return false; }
    });
    if (!valid.length) return;

    const section = document.createElement("section");
    section.className = "research-images";
    const heading = document.createElement("strong");
    heading.textContent = "Related real-world images";
    section.appendChild(heading);
    const grid = document.createElement("div");
    grid.className = "research-image-grid";

    valid.forEach(item => {
      const card = document.createElement("article");
      card.className = "research-image-card";
      const link = document.createElement("a");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", "Open original image");
      const image = document.createElement("img");
      image.src = item.url;
      image.alt = item.description || "Image returned by the research source";
      image.loading = "lazy";
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => card.remove(), { once: true });
      link.appendChild(image);
      card.appendChild(link);

      if (item.description) {
        const caption = document.createElement("p");
        caption.textContent = item.description;
        card.appendChild(caption);
      }
      if (item.sourceUrl) {
        try {
          const sourceUrl = new URL(item.sourceUrl);
          if (["https:", "http:"].includes(sourceUrl.protocol)) {
            const source = document.createElement("a");
            source.href = sourceUrl.href;
            source.target = "_blank";
            source.rel = "noopener noreferrer";
            source.className = "research-image-source";
            source.textContent = "View source";
            card.appendChild(source);
          }
        } catch {}
      }
      grid.appendChild(card);
    });

    if (grid.children.length) {
      section.appendChild(grid);
      host.appendChild(section);
    }
  }

  function renderArtifact(host, artifact) {
    if (window.NexaProjectRenderer?.mount) {
      window.NexaProjectRenderer.mount(host, artifact);
      return;
    }
    const box = document.createElement("div");
    box.className = "artifact";
    box.innerHTML = `<h3>${esc(artifact.title || "Generated project")}</h3><p>${esc(artifact.summary || "Project files created.")}</p>`;
    host.appendChild(box);
  }

  async function callBrain(payload) {
    const token = await accessToken();
    const response = await fetch("/api/brain", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({ error: "The server returned an invalid response." }));
    if (!response.ok || data.success === false) {
      throw new Error(data.error || `Request failed (${response.status}).`);
    }
    return data;
  }

  async function sendSelection(original, concept) {
    if (busy) return;
    add("user", `I choose concept: ${concept.title}`);
    await request({
      message: original,
      selection: concept,
      history: active().messages.slice(0, -1).map(item => ({ role: item.role, content: item.content }))
    });
  }

  async function sendMessage() {
    if (busy) return;
    const message = input.value.trim();
    if (!message && !attachments.length) return;

    input.value = "";
    const files = attachments.slice();
    attachments = [];
    $("#attachmentStrip").hidden = true;
    add("user", message || "Please analyse the attached image.");

    await request({
      message,
      attachments: files,
      history: active().messages.slice(0, -1).map(item => ({ role: item.role, content: item.content })),
      settings: { webSearch: $("#webSearch").checked }
    });
  }

  async function request(payload) {
    busy = true;
    send.disabled = true;

    const typing = document.createElement("div");
    typing.className = "typing";
    typing.textContent = "NexaGPT is thinking…";
    messagesEl.appendChild(typing);
    scrollBottom();

    try {
      const data = await callBrain(payload);
      typing.remove();
      add("assistant", data.reply || "The task finished.", {
        concepts: data.concepts || null,
        originalPrompt: payload.message,
        artifact: data.artifact || null,
        sources: data.sources || null,
        images: data.images || null
      });
      if (voiceMode) speakReply(data.reply || "The task finished.");
    } catch (error) {
      typing.remove();
      add("assistant", `I couldn't complete that request: ${error.message}`);
    } finally {
      busy = false;
      send.disabled = false;
    }
  }

  function openSidebar() {
    sidebar.classList.add("open");
    scrim.classList.add("show");
  }

  function closeSidebar() {
    sidebar.classList.remove("open");
    scrim.classList.remove("show");
  }

  function setBusinessMode(enabled) {
    const main = $(".main-area");
    if (main) main.classList.toggle("business-mode", !!enabled);
    const label = $("#modelLabel");
    if (label) label.textContent = enabled ? "BusinessOS" : "NexaGPT Assistant";
  }

  function navigateTo(view, panel = "assistant") {
    navigationStack.push({
      view: $("#workspaceView").hidden ? "assistant" : "workspace",
      panel: document.querySelector("[data-panel].active")?.dataset.panel || "assistant",
      activeId
    });
    history.pushState({ nexa: true, view, panel }, "");
    setBusinessMode(view !== "assistant" && panel === "business");
    document.querySelectorAll("[data-panel]").forEach(button => {
      button.classList.toggle("active", button.dataset.panel === panel);
    });

    if (view === "assistant") {
      $("#chatView").hidden = false;
      $("#workspaceView").hidden = true;
    } else {
      $("#chatView").hidden = true;
      $("#workspaceView").hidden = false;
      if (window.NexaWorkspace?.render) {
        window.NexaWorkspace.render(panel, $("#workspaceContent"), {
          getToken: accessToken,
          ask: prompt => {
            input.value = prompt;
            navigateTo("assistant", "assistant");
            sendMessage();
          },
          askBusiness: async (message, history) => {
            const data = await callBrain({ message, selection: { kind: "business" }, history: Array.isArray(history) ? history.slice(-12) : [] });
            return data.reply || "BusinessOS did not return a response.";
          }
        });
      } else {
        $("#workspaceContent").innerHTML = "<p>The workspace interface could not load. Refresh and try again.</p>";
      }
    }
    closeSidebar();
  }

  function goBack() {
    if (sidebar.classList.contains("open")) {
      closeSidebar();
      return;
    }
    if (navigationStack.length) {
      const previous = navigationStack.pop();
      activeId = previous.activeId || activeId;
      document.querySelectorAll("[data-panel]").forEach(button => {
        button.classList.toggle("active", button.dataset.panel === previous.panel);
      });
      $("#chatView").hidden = previous.view !== "assistant";
      $("#workspaceView").hidden = previous.view !== "workspace";
      setBusinessMode(previous.view === "workspace" && previous.panel === "business");
      if (previous.view === "workspace") {
        if (window.NexaWorkspace?.render) {
          window.NexaWorkspace.render(previous.panel, $("#workspaceContent"), {
            getToken: accessToken,
            ask: prompt => { input.value = prompt; navigateTo("assistant", "assistant"); sendMessage(); },
            askBusiness: async (message, history) => {
              const data = await callBrain({ message, selection: { kind: "business" }, history: Array.isArray(history) ? history.slice(-12) : [] });
              return data.reply || "BusinessOS did not return a response.";
            }
          });
        }
      }
      render();
      return;
    }
    navigateTo("assistant", "assistant");
  }

  function startNewChat() {
    activeId = crypto.randomUUID();
    conversations.unshift({ id: activeId, title: "New conversation", messages: [], updated: Date.now(), pinned: false });
    persist();
    render();
    navigateTo("assistant", "assistant");
  }

  $("#chatForm").addEventListener("submit", event => {
    event.preventDefault();
    sendMessage();
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  $("#newChat").onclick = startNewChat;
  $("#historyList").addEventListener("click", event => {
    const open = event.target.closest("[data-open]");
    const menu = event.target.closest("[data-menu]");

    if (menu) {
      const id = menu.dataset.menu;
      const conversation = conversations.find(item => item.id === id);
      if (!conversation) return;
      const action = window.prompt("Type PIN to pin/unpin, or DELETE to delete this conversation.");
      if (!action) return;
      if (action.trim().toUpperCase() === "PIN") {
        conversation.pinned = !conversation.pinned;
        persist();
      } else if (action.trim().toUpperCase() === "DELETE") {
        if (!window.confirm("Delete this conversation permanently from this browser?")) return;
        conversations = conversations.filter(item => item.id !== id);
        if (activeId === id) activeId = conversations[0]?.id || crypto.randomUUID();
        persist();
        render();
      }
      return;
    }

    if (open) {
      activeId = open.dataset.open;
      closeSidebar();
      render();
    }
  });

  $("#searchChats").oninput = renderHistory;
  $("#fileInput").onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Only image attachments are enabled in this build.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("Image must be 5 MB or smaller.");
      return;
    }
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    attachments.push({ name: file.name, type: file.type, data });
    $("#attachmentList").innerHTML = attachments.map(item => `<span class="attachment-chip">${esc(item.name)}</span>`).join("");
    $("#attachmentStrip").hidden = false;
    event.target.value = "";
  };

  $("#clearAttachment").onclick = () => {
    attachments = [];
    $("#attachmentStrip").hidden = true;
  };

  $("#openSidebar").onclick = openSidebar;
  $("#closeSidebar").onclick = closeSidebar;
  scrim.onclick = closeSidebar;

  // Edge-swipe inward from either screen edge opens the dashboard.
  let touchStart = null;
  document.addEventListener("touchstart", event => {
    if (!event.touches || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const edge = 24;
    if (touch.clientX <= edge || touch.clientX >= window.innerWidth - edge) {
      touchStart = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    } else {
      touchStart = null;
    }
  }, { passive: true });

  document.addEventListener("touchend", event => {
    if (!touchStart || !event.changedTouches?.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = Math.abs(touch.clientY - touchStart.y);
    const elapsed = Date.now() - touchStart.time;
    if (dy < 85 && elapsed < 700 && Math.abs(dx) > 65) {
      if (touchStart.x <= 24 && dx > 0) openSidebar();
      if (touchStart.x >= window.innerWidth - 24 && dx < 0) openSidebar();
    }
    touchStart = null;
  }, { passive: true });

  window.addEventListener("popstate", () => {
    if (sidebar.classList.contains("open")) {
      closeSidebar();
      return;
    }
    goBack();
  });

  $("#themeToggle").onclick = () => {
    const light = document.documentElement.dataset.theme !== "light";
    document.documentElement.dataset.theme = light ? "light" : "dark";
    localStorage.setItem("nexagpt_theme", light ? "light" : "dark");
  };
  document.documentElement.dataset.theme = localStorage.getItem("nexagpt_theme") || "dark";

  document.querySelectorAll("[data-panel]").forEach(button => {
    button.addEventListener("click", () => {
      const panel = button.dataset.panel;
      navigateTo(panel === "assistant" ? "assistant" : "workspace", panel);
    });
  });

  render();
  refreshAuthState();

  // Installable PWA support. API requests are deliberately never cached.
  let installPrompt = null;
  const installButton = $("#installApp");
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  installButton?.addEventListener("click", async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
  });
  window.addEventListener("appinstalled", () => {
    installButton.hidden = true;
    toast("NexaGPT is installed on your device.");
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js").catch(error => {
      console.warn("NexaGPT offline support could not start:", error);
    }));
  }

  // Separate chat dictation from full-duplex GPT-Live voice conversation.
  const voiceButton = $("#voiceButton");
  const dictationButton = $("#dictationButton");
  const voiceStage = $("#voiceStage");
  // Keep the voice experience outside chat/workspace overflow and stacking contexts.
  // This makes it a genuine viewport-level screen on mobile and desktop.
  if (voiceStage && voiceStage.parentElement !== document.body) document.body.appendChild(voiceStage);
  const voiceTitle = $("#voiceTitle");
  const voiceStatus = $("#voiceStatus");
  const robotOrb = $("#robotOrb");
  const voiceTranscript = $("#voiceTranscript");
  const voiceMic = $("#voiceMic");
  let voiceMode = false;
  let livePeer = null;
  let liveMicStream = null;
  let liveEvents = null;
  let liveAudio = null;
  let liveConnected = false;
  let liveMuted = false;
  let liveClosing = false;
  let lastTranscriptAt = { user: 0, assistant: 0 };
  let liveTranscriptMessages = { user: null, assistant: null };

  function setVoiceStatus(title, status, active = false) {
    if (voiceTitle) voiceTitle.textContent = title;
    if (voiceStatus) voiceStatus.textContent = status;
    robotOrb?.classList.toggle("is-active", active);
  }

  function renderVoiceTranscript() {
    if (!voiceTranscript) return;
    const messages = (active().messages || []).filter(item => item.role === "user" || item.role === "assistant").slice(-60);
    voiceTranscript.replaceChildren();
    if (!messages.length) {
      const empty = document.createElement("div");
      empty.className = "voice-empty";
      empty.textContent = "Your conversation will appear here.";
      voiceTranscript.appendChild(empty);
      return;
    }
    messages.forEach(item => {
      const line = document.createElement("div");
      line.className = "voice-line " + (item.role === "user" ? "user" : "assistant");
      const label = document.createElement("span");
      label.className = "voice-line-label";
      label.textContent = item.role === "user" ? "You" : "NexaGPT";
      const body = document.createElement("span");
      body.textContent = String(item.content || "");
      line.append(label, body);
      voiceTranscript.appendChild(line);
    });
    voiceTranscript.scrollTop = voiceTranscript.scrollHeight;
  }

  function saveLiveTranscript(role, fragment, startMs) {
    const text = String(fragment || "");
    if (!text) return;
    const conversation = active();
    const now = Number.isFinite(startMs) ? startMs : Date.now();
    const last = liveTranscriptMessages[role];
    const sameSpeaker = last && conversation.messages.includes(last) && now - lastTranscriptAt[role] < 2600;
    if (sameSpeaker) {
      last.content += text;
      lastTranscriptAt[role] = now;
      conversation.updated = Date.now();
      persist();
      renderVoiceTranscript();
      return;
    }
    lastTranscriptAt[role] = now;
    const message = { role, content: text };
    conversation.messages.push(message);
    conversation.updated = Date.now();
    if (conversation.title === "New conversation" && role === "user") conversation.title = text.slice(0, 42);
    liveTranscriptMessages[role] = message;
    persist();
    render();
    renderVoiceTranscript();
  }

  function renderLiveEvent(event) {
    if (!event || typeof event !== "object") return;
    if (event.type === "session.started") {
      liveConnected = true;
      setVoiceStatus("I'm here. Let's talk.", "I'm listening. Speak naturally and interrupt me whenever you like.", true);
      return;
    }
    if (event.type === "session.closed") {
      setVoiceStatus("Conversation ended", "Your conversation has been saved.");
      cleanupLiveVoice();
      return;
    }
    if (event.type === "session.input_transcript.delta") {
      saveLiveTranscript("user", event.delta, event.start_ms);
      setVoiceStatus("I'm listening", "You can speak naturally. I'll respond when you're ready.", true);
      return;
    }
    if (event.type === "session.output_transcript.delta") {
      saveLiveTranscript("assistant", event.delta, event.start_ms);
      setVoiceStatus("NexaGPT is speaking", "You can interrupt me at any time.", true);
      return;
    }
    if (event.type === "session.error" || event.type === "error") {
      const message = event.error?.message || event.message || "The live voice session reported a problem.";
      setVoiceStatus("Voice connection issue", message);
    }
  }

  function cleanupLiveVoice() {
    liveClosing = false;
    liveConnected = false;
    liveMuted = false;
    if (liveMicStream) liveMicStream.getTracks().forEach(track => track.stop());
    liveMicStream = null;
    if (liveEvents) liveEvents.close();
    liveEvents = null;
    if (livePeer) livePeer.close();
    livePeer = null;
    if (liveAudio) {
      liveAudio.pause();
      liveAudio.srcObject = null;
      liveAudio.remove();
    }
    liveAudio = null;
    voiceMic?.classList.remove("is-muted");
    if (voiceMic) {
      voiceMic.innerHTML = '🎙<small>Mute</small>';
      voiceMic.setAttribute("aria-label", "Mute microphone");
    }
  }

  async function waitForIceGathering(peer) {
    if (peer.iceGatheringState === "complete") return;
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        peer.removeEventListener("icegatheringstatechange", onChange);
        reject(new Error("The network connection took too long to prepare."));
      }, 12000);
      function onChange() {
        if (peer.iceGatheringState !== "complete") return;
        clearTimeout(timeout);
        peer.removeEventListener("icegatheringstatechange", onChange);
        resolve();
      }
      peer.addEventListener("icegatheringstatechange", onChange);
      onChange();
    });
  }

  async function startLiveVoice() {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      throw new Error("This browser does not support live voice. Please use Chrome on Android.");
    }
    setVoiceStatus("Connecting…", "Allow microphone access when your browser asks.");
    const token = await accessToken();
    const peer = new RTCPeerConnection();
    livePeer = peer;
    liveMicStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
    liveMicStream.getAudioTracks().forEach(track => peer.addTrack(track, liveMicStream));

    liveAudio = document.createElement("audio");
    liveAudio.autoplay = true;
    liveAudio.playsInline = true;
    liveAudio.setAttribute("playsinline", "");
    liveAudio.style.display = "none";
    document.body.appendChild(liveAudio);
    peer.addEventListener("track", event => {
      liveAudio.srcObject = event.streams?.[0] || new MediaStream([event.track]);
      liveAudio.play().catch(() => setVoiceStatus("Tap to enable sound", "Your phone blocked automatic audio playback. Tap the voice screen once."));
    });

    liveEvents = peer.createDataChannel("oai-events");
    liveEvents.addEventListener("message", event => {
      try { renderLiveEvent(JSON.parse(event.data)); } catch {}
    });
    liveEvents.addEventListener("open", () => {
      if (!liveClosing) setVoiceStatus("Connected", "I'm listening. You can talk naturally.", true);
    });
    liveEvents.addEventListener("close", () => {
      if (voiceMode && !liveClosing && livePeer) {
        setVoiceStatus("Connection ended", "Your voice connection was closed.");
        cleanupLiveVoice();
      }
    });
    peer.addEventListener("connectionstatechange", () => {
      if (peer.connectionState === "failed" || peer.connectionState === "disconnected") {
        setVoiceStatus("Connection interrupted", "Check your internet connection and try again.");
      }
    });

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    await waitForIceGathering(peer);
    const rawSdp = peer.localDescription?.sdp || "";
    // Preserve the browser SDP and terminate its final line explicitly for the provider parser.
    const sdp = rawSdp ? (rawSdp.replace(/\r?\n/g, "\r\n").replace(/(?:\r\n)*$/, "") + "\r\n") : "";
    if (!sdp || !/^v=0(?:\r?\n)/.test(sdp) || !/^m=audio /m.test(sdp)) {
      throw new Error("Your phone did not create a complete microphone connection. Please check microphone permission and try again.");
    }

    const response = await fetch("/api/live-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
      },
      body: JSON.stringify({ sdp, history: active().messages.slice(-12).map(item => ({ role: item.role, content: item.content })) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success === false) {
      throw new Error(result.error || "Could not start live voice.");
    }
    if (!result.transport?.sdp) throw new Error("The live voice service returned an incomplete connection.");
    await peer.setRemoteDescription({ type: "answer", sdp: result.transport.sdp });
  }

  function openVoiceMode() {
    if (voiceMode) return;
    voiceMode = true;
    liveClosing = false;
    liveConnected = false;
    liveMuted = false;
    lastTranscriptAt = { user: 0, assistant: 0 };
    liveTranscriptMessages = { user: null, assistant: null };
    document.body.classList.add("nexagpt-voice-open");
    voiceStage.hidden = false;
    voiceStage.setAttribute("aria-hidden", "false");
    renderVoiceTranscript();
    startLiveVoice().catch(error => {
      setVoiceStatus("Couldn't connect", error.message || "Please try again.");
      cleanupLiveVoice();
    });
  }

  function closeVoiceMode() {
    if (liveEvents?.readyState === "open" && liveConnected) {
      liveClosing = true;
      setVoiceStatus("Ending conversation…", "Saving the final part of your conversation.");
      liveEvents.send(JSON.stringify({ type: "session.close" }));
      setTimeout(() => {
        if (liveClosing) cleanupLiveVoice();
      }, 12000);
    } else {
      cleanupLiveVoice();
    }
    voiceMode = false;
    voiceStage.hidden = true;
    voiceStage.setAttribute("aria-hidden", "true");
    document.body.classList.remove("nexagpt-voice-open");
  }

  voiceButton?.addEventListener("click", openVoiceMode);
  voiceMic?.addEventListener("click", () => {
    if (!liveMicStream) return;
    liveMuted = !liveMuted;
    liveMicStream.getAudioTracks().forEach(track => { track.enabled = !liveMuted; });
    voiceMic.classList.toggle("is-muted", liveMuted);
    voiceMic.innerHTML = liveMuted ? '🔇<small>Unmute</small>' : '🎙<small>Mute</small>';
    voiceMic.setAttribute("aria-label", liveMuted ? "Unmute microphone" : "Mute microphone");
    setVoiceStatus(liveMuted ? "Microphone muted" : "I'm listening", liveMuted ? "Tap Unmute when you want to speak." : "I'm listening. Speak naturally.", !liveMuted);
  });
  $("#voiceEnd")?.addEventListener("click", closeVoiceMode);
  $("#closeVoice")?.addEventListener("click", closeVoiceMode);

  // One-shot chat dictation: speech is inserted into the composer for review, never auto-sent.
  dictationButton?.addEventListener("click", () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast("Speech-to-text is not supported here. Try Chrome on Android.");
      return;
    }
    const dictation = new SpeechRecognition();
    dictation.lang = "en-US";
    dictation.continuous = false;
    dictation.interimResults = true;
    dictationButton.classList.add("is-listening");
    let finalText = "";
    dictation.onresult = event => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const part = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += part;
        else interim += part;
      }
      input.value = [input.value.trim(), (finalText || interim).trim()].filter(Boolean).join(" ");
    };
    dictation.onerror = event => toast(event.error === "not-allowed" ? "Allow microphone access in browser settings." : "I couldn't hear that. Please try again.");
    dictation.onend = () => {
      dictationButton.classList.remove("is-listening");
      input.focus();
    };
    try { dictation.start(); } catch { dictationButton.classList.remove("is-listening"); toast("The microphone could not start."); }
  });

})();