export type SoundscapeId = 'rain' | 'forest' | 'white' | 'study' | 'wind' | 'orbital';

export interface SoundscapeDefinition {
  id: SoundscapeId;
  label: string;
  shortLabel: string;
  description: string;
}

export const SOUNDSCAPE_CATALOG: SoundscapeDefinition[] = [
  {
    id: 'rain',
    label: 'Rain',
    shortLabel: 'Rain',
    description: 'Gentle steady rainfall with soft rhythmic swell',
  },
  {
    id: 'forest',
    label: 'Forest',
    shortLabel: 'Forest',
    description: 'Rustling woodland canopy and gentle breeze',
  },
  {
    id: 'white',
    label: 'White Noise',
    shortLabel: 'White Noise',
    description: 'Balanced studio white noise for distraction masking',
  },
  {
    id: 'study',
    label: 'Brown Noise',
    shortLabel: 'Brown Noise',
    description: 'Deep warm low-frequency study rumble',
  },
  {
    id: 'wind',
    label: 'Quiet Wind',
    shortLabel: 'Wind',
    description: 'Slowly drifting resonant air current',
  },
  {
    id: 'orbital',
    label: 'Orbital Hum',
    shortLabel: 'Orbital',
    description: 'Calm low harmonic cabin resonance',
  },
];

interface ActiveChannel {
  gainNode: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
  level: number;
}

export class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels: Map<SoundscapeId, ActiveChannel> = new Map();
  private cleanupTimers: Map<SoundscapeId, number> = new Map();
  private masterVolume = 0.5;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0.0001 : Math.max(0.0001, this.masterVolume * 0.5);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  /**
   * Generates a seamlessly loopable noise buffer with edge crossfading to prevent loop clicks.
   */
  private createSeamlessNoiseBuffer(
    ctx: AudioContext,
    type: 'white' | 'pink' | 'brown',
    seconds = 5
  ): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.35;
      }
    } else if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.1;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    }

    // Apply a 30ms crossfade wrap at loop boundary for click-free infinite looping
    const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.03), Math.floor(length / 8));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = length - fadeSamples + i;
      data[i] = data[i] * t + data[tailIdx] * (1 - t);
    }

    return buffer;
  }

  private buildChannel(ctx: AudioContext, id: SoundscapeId, level: number): ActiveChannel {
    const channelGain = ctx.createGain();
    channelGain.gain.value = 0.0001;
    channelGain.connect(this.masterGain!);

    const sources: AudioScheduledSourceNode[] = [];
    const nodes: AudioNode[] = [channelGain];

    if (id === 'rain') {
      // Primary rainfall body
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.createSeamlessNoiseBuffer(ctx, 'pink', 5);
      rainSrc.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 340;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2700;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 420;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);

      const rainTrim = ctx.createGain();
      rainTrim.gain.value = 0.72;

      rainSrc.connect(hp);
      hp.connect(lp);
      lp.connect(rainTrim);
      rainTrim.connect(channelGain);

      // Subtle high mist / raindrop shimmer
      const mistSrc = ctx.createBufferSource();
      mistSrc.buffer = this.createSeamlessNoiseBuffer(ctx, 'white', 4);
      mistSrc.loop = true;

      const mistFilter = ctx.createBiquadFilter();
      mistFilter.type = 'bandpass';
      mistFilter.frequency.value = 3800;
      mistFilter.Q.value = 0.9;

      const mistTrim = ctx.createGain();
      mistTrim.gain.value = 0.16;

      mistSrc.connect(mistFilter);
      mistFilter.connect(mistTrim);
      mistTrim.connect(channelGain);

      rainSrc.start();
      mistSrc.start();
      lfo.start();
      sources.push(rainSrc, mistSrc, lfo);
      nodes.push(hp, lp, lfoGain, rainTrim, mistFilter, mistTrim);
    } else if (id === 'forest') {
      // Rustling woodland canopy breeze
      const canopySrc = ctx.createBufferSource();
      canopySrc.buffer = this.createSeamlessNoiseBuffer(ctx, 'pink', 6);
      canopySrc.loop = true;

      const canopyBand = ctx.createBiquadFilter();
      canopyBand.type = 'bandpass';
      canopyBand.frequency.value = 1050;
      canopyBand.Q.value = 1.25;

      const breezeLfo = ctx.createOscillator();
      breezeLfo.frequency.value = 0.08;
      const breezeLfoGain = ctx.createGain();
      breezeLfoGain.gain.value = 380;
      breezeLfo.connect(breezeLfoGain);
      breezeLfoGain.connect(canopyBand.frequency);

      // Amplitude breath modulation on canopy
      const canopyAmp = ctx.createGain();
      canopyAmp.gain.value = 0.55;
      const breathLfo = ctx.createOscillator();
      breathLfo.frequency.value = 0.055;
      const breathGain = ctx.createGain();
      breathGain.gain.value = 0.18;
      breathLfo.connect(breathGain);
      breathGain.connect(canopyAmp.gain);

      canopySrc.connect(canopyBand);
      canopyBand.connect(canopyAmp);
      canopyAmp.connect(channelGain);

      // Soft warm woodland floor air
      const floorSrc = ctx.createBufferSource();
      floorSrc.buffer = this.createSeamlessNoiseBuffer(ctx, 'brown', 5);
      floorSrc.loop = true;

      const floorLp = ctx.createBiquadFilter();
      floorLp.type = 'lowpass';
      floorLp.frequency.value = 300;

      const floorGain = ctx.createGain();
      floorGain.gain.value = 0.35;

      floorSrc.connect(floorLp);
      floorLp.connect(floorGain);
      floorGain.connect(channelGain);

      canopySrc.start();
      floorSrc.start();
      breezeLfo.start();
      breathLfo.start();
      sources.push(canopySrc, floorSrc, breezeLfo, breathLfo);
      nodes.push(canopyBand, breezeLfoGain, canopyAmp, breathGain, floorLp, floorGain);
    } else if (id === 'white') {
      // Balanced studio white noise
      const whiteSrc = ctx.createBufferSource();
      whiteSrc.buffer = this.createSeamlessNoiseBuffer(ctx, 'white', 5);
      whiteSrc.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 120;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 6400;

      const trim = ctx.createGain();
      trim.gain.value = 0.52;

      whiteSrc.connect(hp);
      hp.connect(lp);
      lp.connect(trim);
      trim.connect(channelGain);

      whiteSrc.start();
      sources.push(whiteSrc);
      nodes.push(hp, lp, trim);
    } else if (id === 'study') {
      // Warm low brown noise
      const brownSrc = ctx.createBufferSource();
      brownSrc.buffer = this.createSeamlessNoiseBuffer(ctx, 'brown', 5);
      brownSrc.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 440;

      const trim = ctx.createGain();
      trim.gain.value = 0.78;

      brownSrc.connect(lp);
      lp.connect(trim);
      trim.connect(channelGain);

      brownSrc.start();
      sources.push(brownSrc);
      nodes.push(lp, trim);
    } else if (id === 'wind') {
      // Slowly drifting resonant air current
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.createSeamlessNoiseBuffer(ctx, 'pink', 6);
      windSrc.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 510;
      bandpass.Q.value = 2.0;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.085;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 230;
      lfo.connect(lfoGain);
      lfoGain.connect(bandpass.frequency);

      const trim = ctx.createGain();
      trim.gain.value = 0.68;

      windSrc.connect(bandpass);
      bandpass.connect(trim);
      trim.connect(channelGain);

      windSrc.start();
      lfo.start();
      sources.push(windSrc, lfo);
      nodes.push(bandpass, lfoGain, trim);
    } else if (id === 'orbital') {
      // Calm harmonic cabin drone + soft air floor
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 68;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 102.2;

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 185;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.24;

      osc1.connect(droneFilter);
      osc2.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(channelGain);

      const air = ctx.createBufferSource();
      air.buffer = this.createSeamlessNoiseBuffer(ctx, 'brown', 4);
      air.loop = true;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = 250;
      airFilter.Q.value = 0.85;

      const airGain = ctx.createGain();
      airGain.gain.value = 0.28;

      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(channelGain);

      osc1.start();
      osc2.start();
      air.start();
      sources.push(osc1, osc2, air);
      nodes.push(droneFilter, droneGain, airFilter, airGain);
    }

    const now = ctx.currentTime;
    const clampedLevel = Math.max(0.05, Math.min(1, level));
    channelGain.gain.setValueAtTime(0.0001, now);
    channelGain.gain.exponentialRampToValueAtTime(clampedLevel, now + 0.35);

    return {
      gainNode: channelGain,
      sources,
      nodes,
      level: clampedLevel,
    };
  }

  private teardownChannelImmediate(channel: ActiveChannel) {
    channel.sources.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Already disconnected
      }
    });
    channel.nodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // Already disconnected
      }
    });
  }

  public enableSound(id: SoundscapeId, level = 0.8) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const existingTimer = this.cleanupTimers.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      this.cleanupTimers.delete(id);
    }

    const existing = this.channels.get(id);
    if (existing) {
      const clamped = Math.max(0.05, Math.min(1, level));
      existing.level = clamped;
      const now = ctx.currentTime;
      existing.gainNode.gain.cancelScheduledValues(now);
      existing.gainNode.gain.setTargetAtTime(clamped, now, 0.08);
      return;
    }

    const channel = this.buildChannel(ctx, id, level);
    this.channels.set(id, channel);
  }

  public disableSound(id: SoundscapeId) {
    const channel = this.channels.get(id);
    if (!channel) return;
    this.channels.delete(id);

    if (!this.ctx) {
      this.teardownChannelImmediate(channel);
      return;
    }

    const now = this.ctx.currentTime;
    channel.gainNode.gain.cancelScheduledValues(now);
    channel.gainNode.gain.setValueAtTime(Math.max(0.0001, channel.gainNode.gain.value), now);
    channel.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    const timer = window.setTimeout(() => {
      this.teardownChannelImmediate(channel);
      this.cleanupTimers.delete(id);
    }, 280);
    this.cleanupTimers.set(id, timer);
  }

  public setChannelLevel(id: SoundscapeId, level: number) {
    const channel = this.channels.get(id);
    if (!channel || !this.ctx) return;
    const clamped = Math.max(0.05, Math.min(1, level));
    channel.level = clamped;
    const now = this.ctx.currentTime;
    channel.gainNode.gain.cancelScheduledValues(now);
    channel.gainNode.gain.setTargetAtTime(clamped, now, 0.06);
  }

  public syncState(
    activeIds: SoundscapeId[],
    channelLevels: Record<SoundscapeId, number>,
    masterVolume: number,
    playing: boolean
  ) {
    this.masterVolume = Math.max(0, Math.min(1, masterVolume));
    this.muted = !playing;

    if (!playing || activeIds.length === 0) {
      this.stopAll();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.masterVolume * 0.5), now, 0.08);

    const desired = new Set(activeIds);
    for (const activeId of Array.from(this.channels.keys())) {
      if (!desired.has(activeId)) {
        this.disableSound(activeId);
      }
    }

    for (const id of activeIds) {
      const lvl = (channelLevels[id] ?? 80) / 100;
      this.enableSound(id, lvl);
    }
  }

  public setMasterVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.masterVolume * 0.5), now, 0.06);
  }

  public stopAll() {
    this.muted = true;
    for (const id of Array.from(this.channels.keys())) {
      this.disableSound(id);
    }
  }

  public dispose() {
    for (const timer of this.cleanupTimers.values()) {
      window.clearTimeout(timer);
    }
    this.cleanupTimers.clear();
    for (const channel of this.channels.values()) {
      this.teardownChannelImmediate(channel);
    }
    this.channels.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
