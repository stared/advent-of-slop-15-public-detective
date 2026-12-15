// A small room heard from the moving camera. All sources are synthesised.
type At = [number, number];
const door: At = [-1, 4.36];
const laptop: At = [0.33, 0.36];
const windowSeat: At = [-2.1, 0.62];

export class RoomSound {
  private ctx = new AudioContext();
  private input = this.ctx.createGain();
  private master = this.ctx.createGain();
  private noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 5, this.ctx.sampleRate);
  private fixtures = this.ctx.createGain();
  private fan = this.ctx.createGain();
  private position: At = [0, 2.61];
  private yaw = 0;
  private sources = new Map<StereoPannerNode, At>();
  private stepSide = 1;
  private nextPipe = 10;
  private mute = false;
  private nextKnock = 0;
  constructor() {
    const c = this.ctx;
    const channel = this.noise.getChannelData(0);
    for (let i = 0; i < channel.length; i++) channel[i] = 2 * Math.random() - 1;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    this.input.connect(comp).connect(this.master).connect(c.destination);
    this.master.gain.value = 1.86;
    // Short, asymmetric early reflections off the bare floor and rear wall.
    const reverb = c.createConvolver();
    const response = c.createBuffer(2, Math.floor(c.sampleRate * 0.8), c.sampleRate);
    for (let j = 0; j < 2; j++) {
      const data = response.getChannelData(j);
      for (let i = 0; i < data.length; i++) {
        const s = i / c.sampleRate;
        if (s > 0.015) data[i] = (Math.random() - 0.5) * Math.exp(-s * 10);
      }
    }
    reverb.buffer = response;
    const wet = c.createGain();
    wet.gain.value = 0.17;
    this.input.connect(reverb).connect(wet).connect(comp);
    this.fixtures.connect(this.at([-0.4, 0.17]));
    this.fan.connect(this.at(laptop));
    this.fan.gain.value = 0;
    this.bed(50, 0.008, this.fixtures, 0.17);
    this.bed(100, 0.007, this.fixtures, 0.115);
    this.bed(201, 0.0021, this.fixtures, 0.21);
    this.bed(72, 0.009, this.fan, 0.22);
    this.bed(141, 0.004, this.fan, 0.31);
    this.bed(412, 0.022, this.fan, 0.15, true);
    const air = this.at(windowSeat);
    this.bed(142, 0.055, air, 0.076, true);
    this.bed(912, 0.012, air, 0.138, true);
    this.bed(41, 0.019, this.at(door), 0.045);
    this.bed(83.4, 0.006, this.at(door), 0.063);
    this.bed(237, 0.024, this.at(door), 0.083, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void c.suspend();
      else void c.resume();
    });
  }
  private at(point: At) {
    const p = this.ctx.createStereoPanner();
    this.sources.set(p, point);
    p.connect(this.input);
    return p;
  }
  private bed(f: number, volume: number, dest: AudioNode, rate: number, hiss = false) {
    const c = this.ctx;
    const amp = c.createGain();
    amp.gain.value = volume;
    amp.connect(dest);
    const mod = c.createOscillator(),
      depth = c.createGain();
    mod.frequency.value = rate;
    depth.gain.value = volume * 0.54;
    mod.connect(depth).connect(amp.gain);
    mod.start();
    if (hiss) {
      const source = c.createBufferSource(),
        filter = c.createBiquadFilter();
      source.buffer = this.noise;
      source.loop = true;
      filter.type = 'bandpass';
      filter.frequency.value = f;
      filter.Q.value = 1.5;
      source.connect(filter).connect(amp);
      source.start(0, Math.random() * 4);
    } else {
      const tone = c.createOscillator();
      tone.frequency.value = f;
      tone.connect(amp);
      tone.start();
    }
  }
  private pan([x, z]: At) {
    const dx = x - this.position[0],
      dz = z - this.position[1];
    return (0.82 * (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw))) / Math.max(0.7, Math.hypot(dx, dz));
  }
  move(x: number, z: number, yaw: number) {
    this.position = [x, z];
    this.yaw = yaw;
    const now = this.ctx.currentTime;
    for (const [p, source] of this.sources) p.pan.setTargetAtTime(this.pan(source), now, 0.055);
    if (now > this.nextPipe) {
      this.nextPipe = now + 16 + Math.random() * 27;
      this.pulse(408, 251, 0.57, 0.024, 0, windowSeat);
      this.pulse(731, 702, 0.81, 0.008, 0.036, windowSeat);
      this.pulse(358, 350, 0.39, 0.013, 0.73, windowSeat);
    }
  }
  // An impulse excites either a filtered noise band or a resonant tone.
  private pulse(
    from: number,
    to: number,
    duration: number,
    level: number,
    delay = 0,
    point: At | number = 0,
    noise = false,
    attack = 0.004,
  ) {
    const c = this.ctx,
      t = c.currentTime + delay;
    const amp = c.createGain(),
      pan = c.createStereoPanner();
    const vol =
      level /
      (typeof point === 'number'
        ? 1
        : Math.max(1, Math.hypot(point[0] - this.position[0], point[1] - this.position[1]) * 0.63));
    pan.pan.value = typeof point === 'number' ? point : this.pan(point);
    amp.gain.setValueAtTime(0.00001, t);
    amp.gain.exponentialRampToValueAtTime(vol, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    amp.connect(pan).connect(this.input);
    const src = noise ? c.createBufferSource() : c.createOscillator();
    let freq: AudioParam;
    if (src instanceof AudioBufferSourceNode) {
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1;
      freq = filter.frequency;
      src.buffer = this.noise;
      src.connect(filter).connect(amp);
      src.start(t, Math.random());
    } else {
      freq = src.frequency;
      src.connect(amp);
      src.start(t);
    }
    freq.setValueAtTime(from, t);
    freq.exponentialRampToValueAtTime(to, t + duration);
    src.stop(t + duration);
    src.onended = () => {
      amp.disconnect();
      pan.disconnect();
      src.disconnect();
    };
  }
  step(rug: boolean) {
    const side = this.stepSide * 0.18;
    this.stepSide *= -1;
    this.pulse(120, 43, 0.27, rug ? 0.057 : 0.116, 0, side);
    this.pulse(rug ? 360 : 970, 105, 0.33, rug ? 0.085 : 0.164, 0.009, side, true);
    this.pulse(550, 245, 0.14, 0.012, 0.06, -side);
    this.pulse(1300, 345, 0.26, 0.033, 0.066, side, true);
  }
  pencil() {
    this.pulse(1500, 3000, 0.103, 0.057, 0, 0.13, true, 0.035);
    this.pulse(3700, 1800, 0.079, 0.019, 0.042, 0.16, true, 0.022);
  }
  paper(fold = false) {
    for (let i = 0; i < (fold ? 5 : 3); i++)
      this.pulse(1000 + i * 296, 4900 - i * 600, 0.185, 0.092, i * 0.041, -0.16 + i * 0.092, true, 0.035);
  }
  drawer(open: boolean) {
    const loc: At = [0.82, 0.81];
    this.pulse(165, 65, 0.19, 0.09, 0, loc);
    this.pulse(open ? 580 : 260, open ? 260 : 700, 0.54, 0.15, 0.02, loc, true, 0.08);
    this.pulse(119, 54, 0.36, 0.175, 0.273, loc);
    this.pulse(1200, 240, 0.12, 0.19, 0.279, loc, true);
  }
  click() {
    this.pulse(1330, 433, 0.074, 0.052);
    this.pulse(3440, 940, 0.103, 0.086, 0.029, 0, true);
  }
  power(on: boolean) {
    this.click();
    this.fan.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.385);
    this.pulse(on ? 55 : 285, on ? 312 : 45, 1.3, 0.019, 0.062, laptop, false, 0.49);
  }
  drive() {
    this.click();
    this.pulse(60, 186, 1.94, 0.035, 0.01, laptop, false, 0.57);
    for (const t of [0.43, 0.56, 0.594, 0.95, 1.095, 1.143])
      this.pulse(2500, 420, 0.097, 0.097, t, laptop, true);
  }
  switch(on: boolean) {
    this.click();
    this.fixtures.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.07);
  }
  toggle() {
    this.mute = !this.mute;
    this.master.gain.setTargetAtTime(this.mute ? 0 : 1.86, this.ctx.currentTime, 0.02);
    return this.mute;
  }
  knock(reply = false) {
    if (this.ctx.currentTime < this.nextKnock) return;
    this.nextKnock = this.ctx.currentTime + 1.3;
    for (const t of reply ? [0, 0.19, 1.04] : [0, 0.21]) {
      this.pulse(reply ? 108 : 168, 62, 0.45, 0.205, t, door);
      this.pulse(reply ? 244 : 311, 206, 0.24, 0.086, t + 0.01, door);
      this.pulse(reply ? 508 : 1240, 210, 0.16, 0.265, t, door, true);
    }
  }
  scrape() {
    this.pulse(612, 1735, 0.94, 0.18, 0, door, true, 0.27);
    this.pulse(1500, 830, 0.47, 0.12, 0.34, door, true, 0.08);
  }
}
export let sound: RoomSound | undefined;
export function beginAudio() {
  if (!sound && window.AudioContext) sound = new RoomSound();
}
