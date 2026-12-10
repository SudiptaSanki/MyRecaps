import type { BundledTrackId } from '@/types/recap';

export interface BundledTrackMeta {
  id: Exclude<BundledTrackId, 'none' | 'custom'>;
  name: string;
  vibe: string;
  bpm: number;
  licenseNote: string;
}

export const BUNDLED_TRACKS: BundledTrackMeta[] = [
  {
    id: 'dialup-breakbeat',
    name: 'Dial-Up Breakbeat',
    vibe: 'Crisp Y2K breakbeat + warm chords',
    bpm: 124,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'chrome-horizon',
    name: 'Chrome Horizon',
    vibe: 'Glassy FM synth pulse + sub bass',
    bpm: 112,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'pixel-tape',
    name: 'Pixel Tape Loop',
    vibe: 'Retro lo-fi square-wave groove',
    bpm: 98,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
];

function createNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let seed = 918273;
  for (let i = 0; i < len; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    ch[i] = (seed / 4294967296) * 2 - 1;
  }
  return buf;
}

function scheduleTrack(
  ctx: BaseAudioContext,
  destination: AudioNode,
  trackId: Exclude<BundledTrackId, 'none' | 'custom'>,
  durationSec: number,
  startOffset = 0
): void {
  const noiseBuf = createNoiseBuffer(ctx);
  const bpm = trackId === 'dialup-breakbeat' ? 124 : trackId === 'chrome-horizon' ? 112 : 98;
  const stepSec = 60 / bpm / 4; // 16th note
  const totalSteps = Math.ceil(durationSec / stepSec);

  const chordSets: Record<typeof trackId, number[][]> = {
    'dialup-breakbeat': [
      [220, 261.63, 329.63, 392.0], // Am7
      [174.61, 220, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
    ],
    'chrome-horizon': [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 440.0], // Am
      [174.61, 220.0, 261.63, 349.23], // F
      [196.0, 246.94, 293.66, 392.0], // G
    ],
    'pixel-tape': [
      [293.66, 349.23, 440.0], // Dm
      [233.08, 293.66, 349.23], // Bb
      [261.63, 329.63, 392.0], // C
      [220.0, 261.63, 329.63], // Am
    ],
  };

  const chords = chordSets[trackId];

  for (let step = 0; step < totalSteps; step++) {
    const t = startOffset + step * stepSec;
    const barStep = step % 16;
    const chordIdx = Math.floor(step / 16) % chords.length;
    const chord = chords[chordIdx];

    // Kick drum
    const isKick =
      trackId === 'dialup-breakbeat'
        ? barStep === 0 || barStep === 6 || barStep === 10
        : trackId === 'chrome-horizon'
          ? barStep === 0 || barStep === 4 || barStep === 8 || barStep === 12
          : barStep === 0 || barStep === 7 || barStep === 10;

    if (isKick) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      gain.gain.setValueAtTime(0.42, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(t);
      osc.stop(t + 0.17);
    }

    // Snare / crisp clap
    const isSnare = barStep === 4 || barStep === 12;
    if (isSnare) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = trackId === 'pixel-tape' ? 1800 : 2400;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start(t);
      src.stop(t + 0.13);
    }

    // Hi-hat groove
    if (barStep % 2 === 0 || (trackId === 'dialup-breakbeat' && barStep === 15)) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6800;
      const gain = ctx.createGain();
      const accent = barStep % 4 === 2 ? 0.08 : 0.04;
      gain.gain.setValueAtTime(accent, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start(t);
      src.stop(t + 0.05);
    }

    // Bass note on downbeats
    if (barStep === 0 || barStep === 8) {
      const bass = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      bass.type = trackId === 'pixel-tape' ? 'square' : 'sawtooth';
      bass.frequency.setValueAtTime(chord[0] / 2, t);
      filter.type = 'lowpass';
      filter.frequency.value = 460;
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 6);
      bass.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      bass.start(t);
      bass.stop(t + stepSec * 6.2);
    }

    // Chord pad on bar start
    if (barStep === 0) {
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = trackId === 'pixel-tape' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, t);
        filter.frequency.exponentialRampToValueAtTime(620, t + stepSec * 14);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.045, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 15);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(destination);
        osc.start(t);
        osc.stop(t + stepSec * 15.2);
      });
    }

    // Melodic Y2K synth arpeggio
    if (barStep % 2 === 0) {
      const noteFreq = chord[step % chord.length] * 2;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = trackId === 'chrome-horizon' ? 'sine' : trackId === 'pixel-tape' ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(noteFreq, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 1.8);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(t);
      osc.stop(t + stepSec * 1.9);
    }
  }
}

/**
 * Renders a bundled track OR custom AudioBuffer mixed with volume & fade in/out
 * deterministically using OfflineAudioContext for zero-jitter video export.
 */
export async function renderMixToAudioBuffer(options: {
  trackId: BundledTrackId;
  customBuffer: AudioBuffer | null;
  durationSec: number;
  volume: number;
  muted: boolean;
  fadeInSec: number;
  fadeOutSec: number;
}): Promise<AudioBuffer | null> {
  if (options.muted || options.trackId === 'none' || options.volume <= 0.001) {
    return null;
  }
  if (options.trackId === 'custom' && !options.customBuffer) {
    return null;
  }

  const sampleRate = 48000;
  const totalSamples = Math.max(1, Math.ceil(options.durationSec * sampleRate));
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  const master = offline.createGain();
  const vol = Math.min(1, Math.max(0, options.volume));
  const fadeIn = Math.min(options.fadeInSec, options.durationSec * 0.35);
  const fadeOut = Math.min(options.fadeOutSec, options.durationSec * 0.35);

  if (fadeIn > 0.05) {
    master.gain.setValueAtTime(0.0001, 0);
    master.gain.linearRampToValueAtTime(vol, fadeIn);
  } else {
    master.gain.setValueAtTime(vol, 0);
  }

  if (fadeOut > 0.05) {
    const fadeStart = Math.max(fadeIn, options.durationSec - fadeOut);
    master.gain.setValueAtTime(vol, fadeStart);
    master.gain.linearRampToValueAtTime(0.0001, options.durationSec);
  }

  master.connect(offline.destination);

  if (options.trackId === 'custom' && options.customBuffer) {
    const src = offline.createBufferSource();
    src.buffer = options.customBuffer;
    src.loop = options.customBuffer.duration < options.durationSec;
    src.connect(master);
    src.start(0);
  } else if (options.trackId !== 'custom') {
    scheduleTrack(offline, master, options.trackId, options.durationSec, 0);
  }

  return offline.startRendering();
}

export async function decodeUploadedAudio(file: File): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    return await ctx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    ctx.close().catch(() => undefined);
  }
}

export interface AudioPreviewController {
  stop: () => void;
  setVolume: (v: number) => void;
}

export async function startAudioPreview(options: {
  trackId: BundledTrackId;
  customBuffer: AudioBuffer | null;
  volume: number;
  muted: boolean;
  durationSec?: number;
}): Promise<AudioPreviewController | null> {
  if (options.muted || options.trackId === 'none') return null;
  if (options.trackId === 'custom' && !options.customBuffer) return null;

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  await ctx.resume().catch(() => undefined);

  const gain = ctx.createGain();
  gain.gain.value = Math.min(1, Math.max(0, options.volume));
  gain.connect(ctx.destination);

  let stopped = false;

  if (options.trackId === 'custom' && options.customBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = options.customBuffer;
    src.loop = true;
    src.connect(gain);
    src.start(0);
  } else if (options.trackId !== 'custom') {
    const previewLen = options.durationSec ?? 32;
    scheduleTrack(ctx, gain, options.trackId, previewLen, ctx.currentTime + 0.03);
  }

  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      ctx.close().catch(() => undefined);
    },
    setVolume: (v: number) => {
      if (!stopped) {
        gain.gain.setTargetAtTime(Math.min(1, Math.max(0, v)), ctx.currentTime, 0.04);
      }
    },
  };
}
