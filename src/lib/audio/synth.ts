import type { BundledTrackId, GitHubRecapData } from '@/types/recap';

export type SynthTrackId = Exclude<BundledTrackId, 'none' | 'custom'>;

export interface BundledTrackMeta {
  id: SynthTrackId;
  name: string;
  vibe: string;
  bpm: number;
  licenseNote: string;
}

export const BUNDLED_TRACKS: BundledTrackMeta[] = [
  {
    id: 'kinetic-marimba',
    name: 'Kinetic Marimba',
    vibe: 'Minimalist pitched percussion, rim snaps & tight sub',
    bpm: 120,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'dialup-breakbeat',
    name: 'Dial-Up Breakbeat',
    vibe: 'Crisp Y2K breakbeat + electric piano chords',
    bpm: 124,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'chrome-horizon',
    name: 'Chrome Horizon',
    vibe: 'Glassy FM synth pulse + tight sub bass',
    bpm: 112,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'hyperlink-house',
    name: 'Hyperlink House',
    vibe: 'Upbeat Y2K filter house + bright chord stabs',
    bpm: 128,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'pixel-tape',
    name: 'Pixel Tape Loop',
    vibe: 'Retro 8-bit square-wave chiptune groove',
    bpm: 98,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'midnight-terminal',
    name: 'Midnight Terminal',
    vibe: 'Deep cyber-dub bassline + crisp synth plucks',
    bpm: 104,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'cassette-lofi',
    name: 'Cassette Lo-Fi',
    vibe: 'Warm chill boom-bap + dusty Rhodes keys',
    bpm: 86,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
  {
    id: 'arcade-overdrive',
    name: 'Arcade Overdrive',
    vibe: 'Fast retro synthwave drive + sparkling arps',
    bpm: 136,
    licenseNote: 'Original in-app Web Audio synthesis (CC0 / free for commercial & social video export)',
  },
];

/**
 * Picks the best-fitting default soundtrack from the user's real GitHub activity
 * instead of hardcoding one track for every account. Users can change it anytime.
 */
export function recommendTrackForRecap(data: GitHubRecapData): {
  trackId: SynthTrackId;
  reason: string;
} {
  const contribs = data.contributions2026?.value ?? 0;
  const streak = data.longestStreak?.value ?? 0;
  const prs = (data.prsMerged2026?.value ?? 0) + (data.prsOpened2026?.value ?? 0);
  const stars = data.totalStars.value;
  const langCount = data.languages.length;
  const personaCode = data.personality?.code ?? '';

  if (streak >= 45 || contribs >= 2200) {
    return { trackId: 'arcade-overdrive', reason: 'Matched to your high-velocity 2026 streak' };
  }
  if (prs >= 35 || personaCode.includes('ARCH-02')) {
    return { trackId: 'hyperlink-house', reason: 'Matched to your active open-source collaborations' };
  }
  if (stars >= 250 || personaCode.includes('ARCH-05')) {
    return { trackId: 'chrome-horizon', reason: 'Matched to your standout starred repositories' };
  }
  if (contribs >= 900 || streak >= 20) {
    return { trackId: 'dialup-breakbeat', reason: 'Matched to your steady year-long shipping pace' };
  }
  if (langCount >= 4 || personaCode.includes('ARCH-04')) {
    return { trackId: 'pixel-tape', reason: 'Matched to your multi-language stack energy' };
  }
  if (contribs > 0 && contribs < 180) {
    return { trackId: 'cassette-lofi', reason: 'Matched to your laid-back 2026 coding rhythm' };
  }
  return { trackId: 'midnight-terminal', reason: 'Matched to your focused builder cadence' };
}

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

interface TrackSpec {
  bpm: number;
  kicks: number[];
  snares: number[];
  hatMode: '8th' | '16th' | 'offbeat';
  chords: number[][];
  bassWave: OscillatorType;
  padWave: OscillatorType;
  arpWave: OscillatorType;
  arpOctave: number;
  padCutoff: number;
  snareFreq: number;
}

const TRACK_SPECS: Record<SynthTrackId, TrackSpec> = {
  'kinetic-marimba': {
    bpm: 120,
    kicks: [0, 6, 8, 14],
    snares: [4, 12],
    hatMode: '16th',
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 440.0],
      [196.0, 246.94, 293.66, 392.0],
      [220.0, 293.66, 329.63, 440.0],
    ],
    bassWave: 'sine',
    padWave: 'sine',
    arpWave: 'sine',
    arpOctave: 2,
    padCutoff: 1500,
    snareFreq: 3400,
  },
  'dialup-breakbeat': {
    bpm: 124,
    kicks: [0, 6, 10],
    snares: [4, 12],
    hatMode: '8th',
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 329.63],
    ],
    bassWave: 'sawtooth',
    padWave: 'sawtooth',
    arpWave: 'triangle',
    arpOctave: 2,
    padCutoff: 1400,
    snareFreq: 2400,
  },
  'chrome-horizon': {
    bpm: 112,
    kicks: [0, 4, 8, 12],
    snares: [4, 12],
    hatMode: 'offbeat',
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ],
    bassWave: 'triangle',
    padWave: 'sine',
    arpWave: 'sine',
    arpOctave: 2,
    padCutoff: 1800,
    snareFreq: 2800,
  },
  'hyperlink-house': {
    bpm: 128,
    kicks: [0, 4, 8, 12],
    snares: [4, 12],
    hatMode: 'offbeat',
    chords: [
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [293.66, 369.99, 440.0, 554.37], // Dmaj7
      [220.0, 277.18, 329.63, 440.0], // A
    ],
    bassWave: 'sawtooth',
    padWave: 'sawtooth',
    arpWave: 'triangle',
    arpOctave: 2,
    padCutoff: 2100,
    snareFreq: 3100,
  },
  'pixel-tape': {
    bpm: 98,
    kicks: [0, 7, 10],
    snares: [4, 12],
    hatMode: '8th',
    chords: [
      [293.66, 349.23, 440.0],
      [233.08, 293.66, 349.23],
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
    ],
    bassWave: 'square',
    padWave: 'triangle',
    arpWave: 'square',
    arpOctave: 2,
    padCutoff: 1100,
    snareFreq: 1800,
  },
  'midnight-terminal': {
    bpm: 104,
    kicks: [0, 3, 8, 14],
    snares: [4, 12],
    hatMode: '16th',
    chords: [
      [164.81, 196.0, 246.94, 293.66], // Em7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [146.83, 185.0, 220.0, 293.66], // D
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ],
    bassWave: 'sine',
    padWave: 'triangle',
    arpWave: 'sine',
    arpOctave: 2,
    padCutoff: 950,
    snareFreq: 2100,
  },
  'cassette-lofi': {
    bpm: 86,
    kicks: [0, 7, 10],
    snares: [4, 12],
    hatMode: '8th',
    chords: [
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [207.65, 261.63, 311.13, 392.0], // Abmaj7
      [233.08, 293.66, 349.23, 466.16], // Bb6
      [196.0, 233.08, 293.66, 349.23], // Gm7
    ],
    bassWave: 'sine',
    padWave: 'sine',
    arpWave: 'triangle',
    arpOctave: 1,
    padCutoff: 850,
    snareFreq: 1400,
  },
  'arcade-overdrive': {
    bpm: 136,
    kicks: [0, 4, 8, 12, 14],
    snares: [4, 12],
    hatMode: '16th',
    chords: [
      [220.0, 261.63, 329.63, 440.0], // Am
      [261.63, 329.63, 392.0, 523.25], // C
      [293.66, 349.23, 440.0, 587.33], // Dm
      [196.0, 246.94, 293.66, 392.0], // G
    ],
    bassWave: 'sawtooth',
    padWave: 'sawtooth',
    arpWave: 'square',
    arpOctave: 2,
    padCutoff: 2400,
    snareFreq: 2900,
  },
};

function scheduleTrack(
  ctx: BaseAudioContext,
  destination: AudioNode,
  trackId: SynthTrackId,
  durationSec: number,
  startOffset = 0
): void {
  const spec = TRACK_SPECS[trackId] ?? TRACK_SPECS['dialup-breakbeat'];
  const noiseBuf = createNoiseBuffer(ctx);
  const stepSec = 60 / spec.bpm / 4; // 16th note
  const totalSteps = Math.ceil(durationSec / stepSec);

  for (let step = 0; step < totalSteps; step++) {
    const t = startOffset + step * stepSec;
    const barStep = step % 16;
    const chordIdx = Math.floor(step / 16) % spec.chords.length;
    const chord = spec.chords[chordIdx];

    // Kick drum
    if (spec.kicks.includes(barStep)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(t);
      osc.stop(t + 0.17);
    }

    // Snare / crisp clap
    if (spec.snares.includes(barStep)) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = spec.snareFreq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.17, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start(t);
      src.stop(t + 0.13);
    }

    // Hi-hat groove
    const playHat =
      spec.hatMode === '16th'
        ? true
        : spec.hatMode === 'offbeat'
          ? barStep % 4 === 2
          : barStep % 2 === 0;
    if (playHat) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 6800;
      const gain = ctx.createGain();
      const accent = barStep % 4 === 2 ? 0.085 : 0.038;
      gain.gain.setValueAtTime(accent, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start(t);
      src.stop(t + 0.05);
    }

    // Driving bassline
    if (barStep === 0 || barStep === 8 || (trackId === 'arcade-overdrive' && barStep % 4 === 2)) {
      const bass = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      bass.type = spec.bassWave;
      bass.frequency.setValueAtTime(chord[0] / 2, t);
      filter.type = 'lowpass';
      filter.frequency.value = 460;
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 5.5);
      bass.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      bass.start(t);
      bass.stop(t + stepSec * 5.8);
    }

    // Chord pad / house stab
    const playChord =
      trackId === 'hyperlink-house' ? barStep === 0 || barStep === 6 || barStep === 10 : barStep === 0;
    if (playChord) {
      const dur = trackId === 'hyperlink-house' ? stepSec * 3.5 : stepSec * 15;
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = spec.padWave;
        osc.frequency.setValueAtTime(freq, t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(spec.padCutoff, t);
        filter.frequency.exponentialRampToValueAtTime(Math.max(420, spec.padCutoff * 0.45), t + dur);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.045, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(destination);
        osc.start(t);
        osc.stop(t + dur + 0.05);
      });
    }

    // Melodic Y2K synth arpeggio / pitched marimba pluck
    const playArp =
      trackId === 'kinetic-marimba'
        ? barStep % 2 === 0 || barStep === 3 || barStep === 11
        : trackId === 'cassette-lofi'
          ? barStep % 4 === 0
          : barStep % 2 === 0;
    if (playArp) {
      const noteFreq = chord[step % chord.length] * spec.arpOctave;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = spec.arpWave;
      osc.frequency.setValueAtTime(noteFreq, t);
      const decay = trackId === 'kinetic-marimba' ? stepSec * 1.15 : stepSec * 1.8;
      gain.gain.setValueAtTime(
        trackId === 'kinetic-marimba'
          ? 0.095
          : trackId === 'pixel-tape' || trackId === 'arcade-overdrive'
            ? 0.042
            : 0.055,
        t
      );
      gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(t);
      osc.stop(t + decay + 0.02);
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
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
  offsetSec?: number;
}): Promise<AudioPreviewController | null> {
  if (options.muted || options.trackId === 'none') return null;
  if (options.trackId === 'custom' && !options.customBuffer) return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    const startAt = options.offsetSec
      ? options.offsetSec % Math.max(0.1, options.customBuffer.duration)
      : 0;
    src.start(0, startAt);
  } else if (options.trackId !== 'custom') {
    const previewLen = options.durationSec ?? 45;
    scheduleTrack(ctx, gain, options.trackId, previewLen, ctx.currentTime + 0.02);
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
