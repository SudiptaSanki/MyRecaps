import { zipSync } from 'fflate';
import {
  RATIO_DIMENSIONS,
  type AspectRatio,
  type CardDoc,
  type GitHubRecapData,
  type VideoMode,
  type VideoProjectConfig,
} from '@/types/recap';
import { ensureFontsLoaded } from '@/lib/render/fonts';
import {
  createAssetCache,
  getExportDimensions,
  loadImageAsset,
  preloadCardAssets,
  renderCardToCanvas,
  renderIntroOutroCanvas,
  renderTransitionComposite,
} from '@/lib/render/engine';
import {
  buildDefaultKineticConfig,
  getKineticTimelineDuration,
  prepareKineticCardTiles,
  renderKineticReelFrameAt,
} from '@/lib/render/kineticReel';
import { SAMPLE_RECAP_DATA } from '@/lib/templates/sampleData';
import { renderMixToAudioBuffer } from '@/lib/audio/synth';

export function sanitizeFilenameSegment(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'developer';
}

export function buildCardFilename(
  username: string,
  index: number,
  templateId: string,
  ratio: AspectRatio
): string {
  const user = sanitizeFilenameSegment(username);
  const idx = String(index + 1).padStart(2, '0');
  const tag = RATIO_DIMENSIONS[ratio].fileTag;
  return `myrecaps-2026-${user}-${idx}-${templateId}-${tag}.png`;
}

export function buildZipFilename(username: string, ratio: AspectRatio): string {
  return `myrecaps-2026-${sanitizeFilenameSegment(username)}-cards-${RATIO_DIMENSIONS[ratio].fileTag}.zip`;
}

export function buildVideoFilename(
  username: string,
  ratio: AspectRatio,
  ext: 'mp4' | 'webm',
  mode?: VideoMode
): string {
  const modeTag = mode === 'kinetic' ? '-kinetic' : '';
  return `myrecaps-2026-${sanitizeFilenameSegment(username)}${modeTag}-${RATIO_DIMENSIONS[ratio].fileTag}.${ext}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Exports a single card to crisp high-DPI PNG using the exact same Canvas 2D engine as the preview */
export async function exportCardToPngBlob(
  card: CardDoc,
  ratio: AspectRatio,
  highRes = false
): Promise<Blob> {
  await ensureFontsLoaded();
  const cache = createAssetCache();
  await preloadCardAssets([card], cache);

  const { width, height } = getExportDimensions(ratio, highRes);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.');

  renderCardToCanvas(ctx, card, ratio, width, height, {
    animProgress: 1,
    timeSec: 0,
    cache,
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not encode PNG image.'));
    }, 'image/png');
  });
}

/** Exports all cards into one ZIP archive cleanly in-browser */
export async function exportAllCardsToZip(
  cards: CardDoc[],
  ratio: AspectRatio,
  username: string,
  highRes = false,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  await ensureFontsLoaded();
  const cache = createAssetCache();
  await preloadCardAssets(cards, cache);

  const { width, height } = getExportDimensions(ratio, highRes);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  const files: Record<string, Uint8Array> = {};

  for (let i = 0; i < cards.length; i++) {
    onProgress?.(i + 1, cards.length);
    renderCardToCanvas(ctx, cards[i], ratio, width, height, {
      animProgress: 1,
      timeSec: 0,
      cache,
    });
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const fname = buildCardFilename(username, i, cards[i].templateId, ratio);
    files[fname] = bytes;
  }

  const zipped = zipSync(files, { level: 1 });
  const copy = new Uint8Array(zipped.byteLength);
  copy.set(zipped);
  return new Blob([copy.buffer], { type: 'application/zip' });
}

export interface TimelineSegment {
  kind: 'intro' | 'card' | 'outro';
  startSec: number;
  endSec: number;
  durationSec: number;
  card?: CardDoc;
  animationStyle?: CardDoc['animationStyle'];
  transitionIn: VideoProjectConfig['scenes'][number]['transitionIn'];
}

export function buildTimelineSegments(
  cards: CardDoc[],
  video: VideoProjectConfig
): { segments: TimelineSegment[]; totalDurationSec: number } {
  const segments: TimelineSegment[] = [];
  let cursor = 0;

  if (video.intro.enabled) {
    segments.push({
      kind: 'intro',
      startSec: cursor,
      endSec: cursor + video.intro.durationSec,
      durationSec: video.intro.durationSec,
      transitionIn: 'cut',
    });
    cursor += video.intro.durationSec;
  }

  for (const scene of video.scenes) {
    if (!scene.enabled) continue;
    const card = cards.find((c) => c.id === scene.cardId);
    if (!card) continue;
    segments.push({
      kind: 'card',
      startSec: cursor,
      endSec: cursor + scene.durationSec,
      durationSec: scene.durationSec,
      card,
      animationStyle: scene.animationStyle,
      transitionIn: scene.transitionIn,
    });
    cursor += scene.durationSec;
  }

  if (video.outro.enabled) {
    segments.push({
      kind: 'outro',
      startSec: cursor,
      endSec: cursor + video.outro.durationSec,
      durationSec: video.outro.durationSec,
      transitionIn: 'crossfade',
    });
    cursor += video.outro.durationSec;
  }

  return { segments, totalDurationSec: cursor };
}

/**
 * Renders the exact composite video frame at time `timeSec` onto `targetCtx`.
 * Used BOTH by the live video preview player AND the offline frame-by-frame video encoder,
 * ensuring 100% visual parity between preview and exported video!
 */
export function renderTimelineFrameAt(
  targetCtx: CanvasRenderingContext2D,
  prevBuf: HTMLCanvasElement,
  nextBuf: HTMLCanvasElement,
  segments: TimelineSegment[],
  video: VideoProjectConfig,
  ratio: AspectRatio,
  width: number,
  height: number,
  timeSec: number,
  cache = createAssetCache()
): void {
  if (segments.length === 0) return;

  let segIdx = segments.findIndex((s) => timeSec >= s.startSec && timeSec < s.endSec);
  if (segIdx === -1) segIdx = segments.length - 1;
  const seg = segments[segIdx];
  const localT = Math.max(0, timeSec - seg.startSec);
  const entranceDur = Math.min(1.05, seg.durationSec * 0.45);
  const animP = Math.min(1, localT / Math.max(0.2, entranceDur));

  const renderSegmentTo = (
    ctx: CanvasRenderingContext2D,
    s: TimelineSegment,
    p: number,
    tLocal: number
  ) => {
    if (s.kind === 'intro') {
      renderIntroOutroCanvas(ctx, video.intro, width, height, p, false);
    } else if (s.kind === 'outro') {
      renderIntroOutroCanvas(ctx, video.outro, width, height, p, true);
    } else if (s.card) {
      renderCardToCanvas(ctx, s.card, ratio, width, height, {
        animProgress: p,
        timeSec: tLocal,
        animationStyleOverride: s.animationStyle,
        cache,
      });
    }
  };

  const transitionDur = segIdx > 0 && seg.transitionIn !== 'cut' ? 0.5 : 0;

  if (transitionDur > 0 && localT < transitionDur) {
    const prevSeg = segments[segIdx - 1];
    const pCtx = prevBuf.getContext('2d');
    const nCtx = nextBuf.getContext('2d');
    if (pCtx && nCtx) {
      renderSegmentTo(pCtx, prevSeg, 1, prevSeg.durationSec);
      renderSegmentTo(nCtx, seg, animP, localT);
      renderTransitionComposite(
        targetCtx,
        prevBuf,
        nextBuf,
        seg.transitionIn,
        localT / transitionDur,
        width,
        height
      );
      return;
    }
  }

  renderSegmentTo(targetCtx, seg, animP, localT);
}

export interface VideoExportProgress {
  stage: 'preparing' | 'warming' | 'encoding' | 'audio' | 'finalizing';
  percent: number;
  frame?: number;
  totalFrames?: number;
  message: string;
}

export interface VideoExportResult {
  blob: Blob;
  ext: 'mp4' | 'webm';
  mimeType: string;
  encoderUsed: 'webcodecs-mp4' | 'webcodecs-webm' | 'mediarecorder-webm';
  durationSec: number;
}

/**
 * ZERO-LAG OFFLINE FRAME-BY-FRAME VIDEO EXPORTER
 *
 * Eliminates the first-second lag seen in real-time MediaRecorder/SVG implementations:
 * 1. Awaits all fonts + decodes all images + pre-mixes audio BEFORE encoding starts.
 * 2. Runs a warm-up render of every scene to populate treated-image & GPU caches.
 * 3. Feeds Mediabunny CanvasSource deterministic frame timestamps (i / fps) with backpressure,
 *    so even if frame 0 takes 40ms, its timestamp is still exactly 0.000s — zero dropped/duplicated frames!
 * 4. Falls back gracefully to pre-warmed MediaRecorder if WebCodecs is unavailable.
 */
export async function exportRecapVideo(options: {
  cards: CardDoc[];
  video: VideoProjectConfig;
  ratio: AspectRatio;
  customAudioBuffer: AudioBuffer | null;
  recapData?: GitHubRecapData | null;
  signal?: AbortSignal;
  onProgress?: (p: VideoExportProgress) => void;
}): Promise<VideoExportResult> {
  const { cards, video, ratio, customAudioBuffer, recapData, signal, onProgress } = options;
  const isKinetic = video.mode === 'kinetic';
  const kineticConfig = isKinetic
    ? (video.kinetic ?? buildDefaultKineticConfig(recapData ?? SAMPLE_RECAP_DATA))
    : null;

  const { segments, totalDurationSec } = isKinetic && kineticConfig
    ? { segments: [] as TimelineSegment[], totalDurationSec: getKineticTimelineDuration(kineticConfig) }
    : buildTimelineSegments(cards, video);

  if ((!isKinetic && segments.length === 0) || totalDurationSec <= 0) {
    throw new Error('Select at least one card to include in your video.');
  }

  onProgress?.({ stage: 'preparing', percent: 3, message: 'Loading fonts & decoding images…' });

  // 1. Preload every font and image BEFORE touching the encoder
  await ensureFontsLoaded();
  const cache = createAssetCache();
  const activeCards = isKinetic
    ? cards
    : segments.map((s) => s.card).filter((c): c is CardDoc => Boolean(c));
  await preloadCardAssets(activeCards, cache);
  if (kineticConfig?.portraitUrl) {
    await loadImageAsset(kineticConfig.portraitUrl, cache);
  }

  if (signal?.aborted) throw new Error('Export cancelled.');

  // 2. Pre-mix audio offline
  onProgress?.({ stage: 'preparing', percent: 10, message: 'Mixing audio track…' });
  const mixedAudio = await renderMixToAudioBuffer({
    trackId: video.audio.trackId,
    customBuffer: customAudioBuffer,
    durationSec: totalDurationSec,
    volume: video.audio.volume,
    muted: video.audio.muted,
    fadeInSec: video.audio.fadeInSec,
    fadeOutSec: video.audio.fadeOutSec,
  });

  if (signal?.aborted) throw new Error('Export cancelled.');

  const { width, height } = getExportDimensions(ratio, false);
  const fps = video.fps;
  const totalFrames = Math.ceil(totalDurationSec * fps);

  const mainCanvas = document.createElement('canvas');
  mainCanvas.width = width;
  mainCanvas.height = height;
  const mainCtx = mainCanvas.getContext('2d', { alpha: false });
  if (!mainCtx) throw new Error('Canvas 2D context is unavailable.');

  const prevBuf = document.createElement('canvas');
  prevBuf.width = width;
  prevBuf.height = height;
  const nextBuf = document.createElement('canvas');
  nextBuf.width = width;
  nextBuf.height = height;

  const kineticTiles = isKinetic ? prepareKineticCardTiles(cards, ratio, cache) : [];

  const renderFrame = (tSec: number) => {
    if (isKinetic && kineticConfig) {
      renderKineticReelFrameAt(mainCtx, kineticConfig, width, height, tSec, cache, kineticTiles);
    } else {
      renderTimelineFrameAt(mainCtx, prevBuf, nextBuf, segments, video, ratio, width, height, tSec, cache);
    }
  };

  // 3. WARM-UP PASS: render key frames once before recording so treated images,
  // font glyphs, and GPU canvas textures are already hot for frame 0!
  onProgress?.({ stage: 'warming', percent: 15, message: 'Warming up renderer caches…' });
  if (isKinetic) {
    for (const frac of [0.1, 0.25, 0.45, 0.72, 0.88, 0]) {
      renderFrame(totalDurationSec * frac);
    }
  } else {
    for (const seg of segments) {
      renderFrame(seg.startSec + seg.durationSec * 0.5);
    }
    renderFrame(0);
  }

  if (signal?.aborted) throw new Error('Export cancelled.');

  // 4. Primary path: WebCodecs via Mediabunny (deterministic offline timestamps!)
  const hasWebCodecs = typeof VideoEncoder !== 'undefined';

  if (hasWebCodecs) {
    try {
      const mb = await import('mediabunny');

      const canMp4Video = await mb.canEncodeVideo('avc', { width, height, bitrate: 8_000_000 });
      const canMp4Audio = !mixedAudio || (await mb.canEncodeAudio('aac', { bitrate: 128_000 }));
      const useMp4 = canMp4Video && canMp4Audio;

      const canWebmVideo = !useMp4
        ? await mb.canEncodeVideo('vp9', { width, height, bitrate: 7_000_000 }) ||
          await mb.canEncodeVideo('vp8', { width, height, bitrate: 7_000_000 })
        : false;

      if (useMp4 || canWebmVideo) {
        const format = useMp4 ? new mb.Mp4OutputFormat({ fastStart: 'in-memory' }) : new mb.WebMOutputFormat();
        const target = new mb.BufferTarget();
        const output = new mb.Output({ format, target });

        const videoCodec = useMp4
          ? 'avc'
          : (await mb.canEncodeVideo('vp9', { width, height, bitrate: 7_000_000 }))
            ? 'vp9'
            : 'vp8';

        const videoSource = new mb.CanvasSource(mainCanvas, {
          codec: videoCodec,
          bitrate: useMp4 ? 8_500_000 : 7_000_000,
          keyFrameInterval: 2,
        });
        output.addVideoTrack(videoSource, { frameRate: fps });

        let audioSource: InstanceType<typeof mb.AudioBufferSource> | null = null;
        if (mixedAudio) {
          const audioCodec = useMp4 ? 'aac' : 'opus';
          const audioOk = await mb.canEncodeAudio(audioCodec, { bitrate: 128_000 });
          if (audioOk) {
            audioSource = new mb.AudioBufferSource({
              codec: audioCodec,
              bitrate: 128_000,
            });
            output.addAudioTrack(audioSource);
          }
        }

        await output.start();

        const frameDur = 1 / fps;
        for (let f = 0; f < totalFrames; f++) {
          if (signal?.aborted) {
            await output.cancel().catch(() => undefined);
            throw new Error('Export cancelled.');
          }

          const tSec = f * frameDur;
          renderFrame(tSec);

          await videoSource.add(tSec, frameDur);

          if (f % 4 === 0 || f === totalFrames - 1) {
            const pct = 18 + Math.round(((f + 1) / totalFrames) * 72);
            onProgress?.({
              stage: 'encoding',
              percent: pct,
              frame: f + 1,
              totalFrames,
              message: `Rendering frame ${f + 1} of ${totalFrames}…`,
            });
            // Yield micro-slice so UI progress bar stays silky smooth
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        videoSource.close();

        if (audioSource && mixedAudio) {
          onProgress?.({ stage: 'audio', percent: 93, message: 'Encoding synchronized audio…' });
          await audioSource.add(mixedAudio);
          audioSource.close();
        }

        onProgress?.({ stage: 'finalizing', percent: 97, message: 'Packaging final video file…' });
        await output.finalize();

        const buffer = target.buffer;
        if (!buffer) throw new Error('Encoder produced an empty output.');

        const ext = useMp4 ? 'mp4' : 'webm';
        const mimeType = useMp4 ? 'video/mp4' : 'video/webm';
        const blob = new Blob([buffer], { type: mimeType });

        onProgress?.({ stage: 'finalizing', percent: 100, message: 'Video ready!' });
        return {
          blob,
          ext,
          mimeType,
          encoderUsed: useMp4 ? 'webcodecs-mp4' : 'webcodecs-webm',
          durationSec: totalDurationSec,
        };
      }
    } catch (err) {
      if (signal?.aborted) throw err;
      // Fall through to pre-warmed MediaRecorder fallback if WebCodecs rejects config
      console.warn('WebCodecs path fell back to MediaRecorder:', err);
    }
  }

  // 5. Fallback path: Pre-warmed MediaRecorder (for older browsers without WebCodecs)
  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      'This browser does not support client-side video encoding (WebCodecs or MediaRecorder). Try Chrome, Edge, or Safari 16.4+, or download PNG cards instead.'
    );
  }

  const stream = mainCanvas.captureStream(fps);
  const tracks: MediaStreamTrack[] = [...stream.getVideoTracks()];

  let audioCtx: AudioContext | null = null;
  let audioSrcNode: AudioBufferSourceNode | null = null;

  if (mixedAudio) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AC();
    await audioCtx.resume().catch(() => undefined);
    const dest = audioCtx.createMediaStreamDestination();
    audioSrcNode = audioCtx.createBufferSource();
    audioSrcNode.buffer = mixedAudio;
    audioSrcNode.connect(dest);
    tracks.push(...dest.stream.getAudioTracks());
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';

  const combinedStream = new MediaStream(tracks);
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 6_500_000,
    audioBitsPerSecond: 128_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  recorder.start(250);
  audioSrcNode?.start(0);

  const startMs = performance.now();
  while (true) {
    if (signal?.aborted) {
      recorder.stop();
      combinedStream.getTracks().forEach((t) => t.stop());
      audioCtx?.close().catch(() => undefined);
      throw new Error('Export cancelled.');
    }

    const elapsed = (performance.now() - startMs) / 1000;
    const tSec = Math.min(totalDurationSec, elapsed);
    renderFrame(tSec);

    const pct = 18 + Math.round((tSec / totalDurationSec) * 78);
    onProgress?.({
      stage: 'encoding',
      percent: pct,
      message: `Recording fallback WebM (${tSec.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s)…`,
    });

    if (elapsed >= totalDurationSec) break;
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  const blob = await stopped;
  combinedStream.getTracks().forEach((t) => t.stop());
  audioCtx?.close().catch(() => undefined);

  onProgress?.({ stage: 'finalizing', percent: 100, message: 'Video ready!' });
  return {
    blob,
    ext: 'webm',
    mimeType,
    encoderUsed: 'mediarecorder-webm',
    durationSec: totalDurationSec,
  };
}

/** Share helpers: native Web Share API where supported, otherwise download + open social composer */
export function canNativeShareFiles(file: File): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  );
}

export async function tryNativeShareFile(
  blob: Blob,
  filename: string,
  title: string,
  text: string
): Promise<boolean> {
  const file = new File([blob], filename, { type: blob.type });
  if (!canNativeShareFiles(file)) return false;
  try {
    await navigator.share({ title, text, files: [file] });
    return true;
  } catch {
    return false;
  }
}

export function openXShareIntent(username: string): void {
  const text = `My 2026 Recap for @${username}, built with My Recaps.`;
  const url = `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function openLinkedInShareIntent(): void {
  const url = 'https://www.linkedin.com/feed/?shareActive=true';
  window.open(url, '_blank', 'noopener,noreferrer');
}
