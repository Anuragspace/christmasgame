/**
 * Procedural Web Audio API soundscape for "Find Your Santa":
 * - Soft winter breeze bed
 * - Gentle crunch footsteps on snow/stone
 * - Magical soft celesta chime on clue discovery
 * - Realistic wooden door knock
 * - Warm music-box holiday chords inside Santa's room & letter
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private muted = false;
  private melodyTimer: number | null = null;
  private stepCooldown = 0;

  public unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // Soft filtered pink-ish wind bed
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 1.8;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.08);
    }
    return this.muted;
  }

  public setInteriorMode(inside: boolean) {
    if (!this.windGain || !this.ctx) return;
    this.windGain.gain.setTargetAtTime(inside ? 0.03 : 0.14, this.ctx.currentTime, 0.5);
    if (inside && this.melodyTimer === null) {
      this.startHolidayMusicBox();
    } else if (!inside && this.melodyTimer !== null) {
      window.clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  public playFootstep(dt: number, isMoving: boolean, isJogging: boolean) {
    if (!isMoving || !this.ctx || !this.masterGain || this.muted) {
      this.stepCooldown = Math.min(this.stepCooldown, 0.12);
      return;
    }
    this.stepCooldown -= dt;
    if (this.stepCooldown > 0) return;
    this.stepCooldown = isJogging ? 0.31 : 0.47;

    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.075);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.25;
    }
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 950 + Math.random() * 350;
    f.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(isJogging ? 0.13 : 0.085, now);
    s.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    s.start(now);
  }

  /** Gentle warm celesta welcome chord when starting the adventure */
  public playStartWelcome() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      this.tone(freq, now + i * 0.11, 1.15, 0.085, 'sine');
    });
  }

  /** Soft wooden door latch sound when entering/exiting a cozy home */
  public playDoorLatch() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(175, now, 0.08, 0.14, 'triangle');
    this.tone(240, now + 0.07, 0.09, 0.1, 'sine');
  }

  /** Subtle warm sleigh-bell sparkle when unlocking & entering Santa's home */
  public playSantaDoorEnter() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      this.tone(freq, now + i * 0.07, 0.9, 0.095, 'sine');
    });
  }

  /** Ascending celesta chime that rises gently with clue step 1..6 */
  public playClueChime(step = 1) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const semiShift = Math.pow(2, Math.min(step - 1, 6) / 12);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.tone(freq * semiShift, now + i * 0.085, 0.58, 0.105, 'sine');
    });
  }

  /** Warm subtle twinkle when revealing the magical gift box */
  public playMagicReveal() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 987.77, 1318.5, 1567.98].forEach((f, i) => {
      this.tone(f, now + i * 0.065, 1.1, 0.095, 'sine');
    });
  }

  public playDoorKnock() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.19, 0.38].forEach((offset) => {
      this.tone(135, now + offset, 0.11, 0.32, 'triangle');
      this.tone(82, now + offset, 0.09, 0.24, 'sine');
    });
  }

  public playWrongDoor() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(392, now, 0.22, 0.1, 'sine');
    this.tone(349.23, now + 0.14, 0.32, 0.09, 'sine');
  }

  public playGiftOpen() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66]; // Cmaj9 sparkle
    chord.forEach((freq, i) => {
      this.tone(freq, now + i * 0.08, 1.35, 0.11, 'sine');
    });
  }

  public playBikeBell() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.tone(1760, now, 0.25, 0.12, 'sine');
    this.tone(2637, now, 0.2, 0.07, 'sine');
    this.tone(1760, now + 0.13, 0.35, 0.12, 'sine');
    this.tone(2637, now + 0.13, 0.28, 0.07, 'sine');
  }

  public playSantaChuckle() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Cheerful playful "Ho! Ho! Ho!" warm rhythmic notes
    [0, 0.2, 0.4].forEach((offset, i) => {
      const f = 196 - i * 14;
      this.tone(f, now + offset, 0.16, 0.16, 'triangle');
      this.tone(f * 2, now + offset + 0.02, 0.14, 0.08, 'sine');
    });
  }

  private startHolidayMusicBox() {
    // Gentle original warm celesta motif (F major / D minor nostalgic lullaby)
    const seq = [
      523.25, 659.25, 587.33, 440.0,
      523.25, 783.99, 659.25, 0,
      587.33, 698.46, 659.25, 523.25,
      440.0, 523.25, 587.33, 0,
    ];
    let idx = 0;
    const tick = () => {
      if (!this.ctx || !this.masterGain || this.muted) return;
      const f = seq[idx % seq.length];
      idx++;
      if (f > 0) {
        this.tone(f, this.ctx.currentTime, 0.95, 0.075, 'sine');
      }
    };
    tick();
    this.melodyTimer = window.setInterval(tick, 560);
  }

  private tone(freq: number, startTime: number, dur: number, vol: number, type: OscillatorType) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(vol, startTime + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  public dispose() {
    if (this.melodyTimer !== null) {
      window.clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
