type SfxName =
  | 'swing'
  | 'arrow'
  | 'fire'
  | 'lightning'
  | 'frost'
  | 'chaos'
  | 'buff'
  | 'dodge'
  | 'perfectDodge'
  | 'hit'
  | 'crit'
  | 'corpseExplode'
  | 'playerHit'
  | 'heartbeat'
  | 'flask'
  | 'lootCommon'
  | 'lootRare'
  | 'lootUnique'
  | 'levelUp'
  | 'bossWarn'
  | 'riftStart'
  | 'corruptSuccess'
  | 'corruptBrick'
  | 'death'
  | 'victory';

class DarkFantasyAudio {
  private ctx: AudioContext | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private muted = false;
  private lowHpActive = false;
  private lastPlayed: Record<string, number> = {};

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterFilter = this.ctx.createBiquadFilter();
        this.masterFilter.type = 'lowpass';
        this.masterFilter.frequency.value = 18000;
        this.masterFilter.Q.value = 0.8;
        this.masterFilter.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  /**
   * Low-HP Crisis Audio Filtering (HP <= 25%):
   * Sweeps master BiquadFilterNode down to 560Hz so battlefield noise feels muffled
   * while heartbeat and critical chimes cut cleanly through.
   */
  public setLowHpFilter(active: boolean): void {
    if (this.lowHpActive === active) return;
    this.lowHpActive = active;
    if (!this.ctx || !this.masterFilter) return;
    const t = this.ctx.currentTime;
    this.masterFilter.frequency.cancelScheduledValues(t);
    this.masterFilter.frequency.setTargetAtTime(active ? 560 : 18000, t, 0.14);
  }

  public play(name: SfxName): void {
    const nowMs = performance.now();
    const minGap = name === 'hit' ? 42 : name === 'swing' ? 58 : name === 'heartbeat' ? 680 : 32;
    if (this.lastPlayed[name] && nowMs - this.lastPlayed[name] < minGap) return;
    this.lastPlayed[name] = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    // ±8% subtle pitch randomization on repeated combat FX to prevent ear fatigue
    const pitchJitter = ['swing', 'arrow', 'hit', 'crit', 'fire', 'lightning', 'chaos'].includes(
      name
    )
      ? 0.92 + Math.random() * 0.16
      : 1.0;

    const tone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType,
      vol: number,
      delay = 0,
      bypassFilter = false
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freqStart * pitchJitter), t + delay);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd * pitchJitter),
        t + delay + dur
      );
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(vol, t + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
      osc.connect(gain);
      if (bypassFilter || !this.masterFilter) {
        gain.connect(ctx.destination);
      } else {
        gain.connect(this.masterFilter);
      }
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.025);
    };

    switch (name) {
      case 'swing':
        tone(255, 82, 0.11, 'sawtooth', 0.08);
        break;
      case 'arrow':
        tone(790, 260, 0.085, 'triangle', 0.065);
        break;
      case 'fire':
        tone(195, 58, 0.2, 'sawtooth', 0.09);
        tone(330, 115, 0.16, 'triangle', 0.05);
        break;
      case 'lightning':
        tone(1020, 310, 0.11, 'square', 0.055);
        tone(660, 175, 0.13, 'sawtooth', 0.045, 0.025);
        break;
      case 'frost':
        tone(640, 290, 0.22, 'sine', 0.075);
        tone(960, 480, 0.18, 'triangle', 0.05);
        break;
      case 'chaos':
        tone(340, 130, 0.17, 'sawtooth', 0.07);
        tone(180, 95, 0.2, 'sine', 0.06);
        break;
      case 'buff':
        tone(260, 520, 0.26, 'triangle', 0.07);
        tone(390, 780, 0.26, 'sine', 0.05, 0.06);
        break;
      case 'dodge':
        tone(320, 120, 0.13, 'sine', 0.08);
        break;
      case 'perfectDodge':
        // Crisp high-tension clutch swoosh + crystalline harmonic shimmer
        tone(240, 680, 0.16, 'sine', 0.11, 0, true);
        tone(880, 1320, 0.28, 'triangle', 0.09, 0.04, true);
        tone(1320, 1760, 0.34, 'sine', 0.06, 0.08, true);
        break;
      case 'hit':
        tone(155, 54, 0.07, 'square', 0.052);
        break;
      case 'crit':
        tone(540, 180, 0.13, 'sawtooth', 0.085);
        tone(920, 640, 0.11, 'triangle', 0.06);
        break;
      case 'corpseExplode':
        tone(140, 38, 0.26, 'sawtooth', 0.11);
        tone(280, 72, 0.19, 'triangle', 0.08, 0.02);
        break;
      case 'playerHit':
        tone(115, 42, 0.18, 'sawtooth', 0.12, 0, true);
        break;
      case 'heartbeat':
        // Dual thump bypassing lowpass filter for unmistakable clutch dread
        tone(68, 42, 0.12, 'sine', 0.16, 0, true);
        tone(60, 36, 0.15, 'sine', 0.12, 0.18, true);
        break;
      case 'flask':
        tone(420, 680, 0.16, 'sine', 0.075, 0, true);
        tone(620, 880, 0.14, 'triangle', 0.045, 0.05, true);
        break;
      case 'lootCommon':
        tone(180, 95, 0.08, 'triangle', 0.05);
        break;
      case 'lootRare':
        tone(587.3, 587.3, 0.18, 'triangle', 0.09, 0, true);
        tone(880.0, 880.0, 0.26, 'sine', 0.09, 0.07, true);
        break;
      case 'lootUnique':
        // Iconic penetrating high-resonance metallic "TING!" bell chord
        tone(1046.5, 1046.5, 0.45, 'sine', 0.12, 0, true);
        tone(1568.0, 1568.0, 0.52, 'triangle', 0.09, 0.02, true);
        tone(2093.0, 2093.0, 0.6, 'sine', 0.07, 0.06, true);
        tone(523.25, 523.25, 0.55, 'triangle', 0.08, 0.12, true);
        break;
      case 'levelUp':
        tone(261.6, 261.6, 0.2, 'triangle', 0.09, 0, true);
        tone(329.6, 329.6, 0.22, 'triangle', 0.09, 0.09, true);
        tone(392.0, 392.0, 0.24, 'triangle', 0.09, 0.18, true);
        tone(523.2, 523.2, 0.48, 'sine', 0.11, 0.27, true);
        break;
      case 'bossWarn':
        tone(110, 72, 0.48, 'sawtooth', 0.11, 0, true);
        tone(164, 105, 0.42, 'triangle', 0.08, 0.08, true);
        break;
      case 'riftStart':
        tone(90, 260, 0.4, 'sawtooth', 0.1, 0, true);
        tone(220, 68, 0.52, 'sine', 0.11, 0.12, true);
        break;
      case 'corruptSuccess':
        tone(330, 660, 0.24, 'triangle', 0.1, 0, true);
        tone(660, 990, 0.4, 'sine', 0.1, 0.1, true);
        break;
      case 'corruptBrick':
        tone(210, 62, 0.42, 'sawtooth', 0.11, 0, true);
        tone(138, 45, 0.46, 'square', 0.07, 0.08, true);
        break;
      case 'death':
        tone(196, 82, 0.55, 'sawtooth', 0.11, 0, true);
        tone(146, 55, 0.65, 'sine', 0.1, 0.16, true);
        break;
      case 'victory':
        tone(293.6, 293.6, 0.22, 'triangle', 0.09, 0, true);
        tone(369.9, 369.9, 0.24, 'triangle', 0.09, 0.1, true);
        tone(440.0, 440.0, 0.28, 'triangle', 0.09, 0.2, true);
        tone(587.3, 587.3, 0.55, 'sine', 0.11, 0.3, true);
        break;
    }
  }
}

export const sfx = new DarkFantasyAudio();
