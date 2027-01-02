import { createPlatformAudioContext } from '../platform';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private step = 0;
  private lastSfxMs: Record<string, number> = {};
  private cachedNoiseBuffer: AudioBuffer | null = null;

  public bgmEnabled = true;
  public sfxEnabled = true;
  private intensity = 0; // 0 = normal, 1 = boss/overdrive

  private canPlaySfx(key: string, minIntervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastSfxMs[key] || 0;
    if (now - prev < minIntervalMs) return false;
    this.lastSfxMs[key] = now;
    return true;
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.cachedNoiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 0.45);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.cachedNoiseBuffer = buf;
    }
    return this.cachedNoiseBuffer;
  }

  public unlock(): void {
    if (!this.ctx) {
      const created = createPlatformAudioContext();
      if (!created) return;
      this.ctx = created;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.75 : 0;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? 0.28 : 0;
      this.bgmGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(enabled ? 0.28 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.75 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public setIntensity(val: number): void {
    this.intensity = val;
  }

  public startBgm(): void {
    this.unlock();
    if (this.bgmTimer !== null) return;
    this.step = 0;
    const bassNotes = [55, 55, 65.41, 55, 73.42, 73.42, 65.41, 82.41];
    const arpNotes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 293.66];
    const bossArp = [220, 233.08, 329.63, 349.23, 440, 466.16, 349.23, 329.63];

    this.bgmTimer = setInterval(() => {
      if (!this.ctx || !this.bgmGain || !this.bgmEnabled || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.step % 16;

      // Kick on 0, 4, 8, 12
      if (idx % 4 === 0) {
        this.playKick(now);
      }
      // Hi-hat on off-beats
      if (idx % 2 === 1) {
        this.playHat(now, idx % 4 === 3 ? 0.14 : 0.07);
      }
      // Synthwave driving bass
      const bassFreq = bassNotes[Math.floor(idx / 2) % bassNotes.length];
      this.playBassNote(now, bassFreq, 0.13);

      // Lead arpeggio
      if (idx % 2 === 0 || this.intensity > 0.5) {
        const scale = this.intensity > 0.5 ? bossArp : arpNotes;
        const note = scale[(idx + Math.floor(this.step / 16)) % scale.length];
        this.playArpNote(now, note * (this.intensity > 0.5 ? 1.5 : 1), 0.085);
      }

      this.step++;
    }, 135);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playKick(time: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.11);
    g.gain.setValueAtTime(0.65, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  private playHat(time: number, vol: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const buffer = this.getNoiseBuffer();
    if (!buffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);
    noise.start(time);
    noise.stop(time + 0.032);
  }

  private playBassNote(time: number, freq: number, dur: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(550, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);
    g.gain.setValueAtTime(0.26, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  private playArpNote(time: number, freq: number, dur: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.16, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  public playShoot(pitchJitter = 1): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    if (!this.canPlaySfx('shoot', 48)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(190 * pitchJitter, now + 0.065);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playMissile(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playLightning(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    if (!this.canPlaySfx('lightning', 65)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.05);
    osc.frequency.linearRampToValueAtTime(1100, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playRailgun(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.34);
    osc2.frequency.setValueAtTime(240, now);
    osc2.frequency.exponentialRampToValueAtTime(45, now + 0.34);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g);
    osc2.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.37);
    osc2.stop(now + 0.37);
  }

  public playHit(crit = false): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    if (!this.canPlaySfx(crit ? 'crit' : 'hit', 42)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = crit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(crit ? 1080 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(crit ? 520 : 150, now + 0.055);
    g.gain.setValueAtTime(crit ? 0.18 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playExplosion(large = false): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    if (!this.canPlaySfx(large ? 'expL' : 'expS', large ? 90 : 65)) return;
    const now = this.ctx.currentTime;
    const dur = large ? 0.42 : 0.18;
    const buffer = this.getNoiseBuffer();
    if (!buffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(large ? 900 : 1400, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(large ? 0.42 : 0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + dur + 0.01);
  }

  public playDash(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.12);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playPickup(pitch = 1): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    if (!this.canPlaySfx('pickup', 38)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(1180 * pitch, now + 0.075);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playLevelUp(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playOverdrive(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playPlayerHurt(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playBossWarning(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.26;
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.linearRampToValueAtTime(160, t + 0.2);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.23);
    }
  }

  public playSynergyChime(): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}
