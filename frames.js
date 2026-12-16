class Frames extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(320);
    this.index = 0;
    this.sum = 0;
    this.n = 0;
    this.phase = 0;
  }
  process(inputs) {
    const channel = inputs[0][0];
    if (!channel) return true;
    for (const x of channel) {
      this.sum += x;
      this.n++;
      this.phase += 16000;
      if (this.phase >= sampleRate) {
        this.phase -= sampleRate;
        this.buffer[this.index++] = this.sum / this.n;
        this.n = 0;
        this.sum = 0;
        if (this.index === 320) {
          this.port.postMessage(this.buffer);
          this.index = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor("frames", Frames);
