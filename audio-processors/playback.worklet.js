class PCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.audioQueue = [];
    this.currentOffset = 0;
    this.port.onmessage = event => {
      if (event.data === "interrupt") {
        this.audioQueue = [];
        this.currentOffset = 0;
      } else if (event.data instanceof Float32Array) {
        this.audioQueue.push(event.data);
      }
    };
  }
  process(inputs, outputs) {
    const output = outputs[0];
    if (!output || !output.length) return true;
    const channel = output[0];
    let outputIndex = 0;
    while (outputIndex < channel.length && this.audioQueue.length) {
      const current = this.audioQueue[0];
      if (!current || !current.length) {
        this.audioQueue.shift();
        this.currentOffset = 0;
        continue;
      }
      const count = Math.min(channel.length - outputIndex, current.length - this.currentOffset);
      for (let i = 0; i < count; i++) channel[outputIndex++] = current[this.currentOffset++];
      if (this.currentOffset >= current.length) {
        this.audioQueue.shift();
        this.currentOffset = 0;
      }
    }
    while (outputIndex < channel.length) channel[outputIndex++] = 0;
    return true;
  }
}
registerProcessor("pcm-processor", PCMProcessor);
