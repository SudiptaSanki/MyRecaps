import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Film,
  ImagePlus,
  Loader2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Square,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  RATIO_DIMENSIONS,
  type AspectRatio,
  type BundledTrackId,
  type KineticPacing,
  type KineticTheme,
  type KineticWordEffect,
  type SceneAnimationStyle,
  type TransitionStyle,
  type VideoMode,
} from '@/types/recap';
import { useProjectStore } from '@/lib/store/projectStore';
import {
  buildTimelineSegments,
  buildVideoFilename,
  exportRecapVideo,
  openLinkedInShareIntent,
  openXShareIntent,
  renderTimelineFrameAt,
  triggerBlobDownload,
  tryNativeShareFile,
  type VideoExportProgress,
  type VideoExportResult,
} from '@/lib/export/exporter';
import { ensureFontsLoaded } from '@/lib/render/fonts';
import { loadImageAsset, preloadCardAssets, sharedAssetCache } from '@/lib/render/engine';
import {
  buildDefaultKineticConfig,
  getKineticTimelineDuration,
  prepareKineticCardTiles,
  renderKineticReelFrameAt,
} from '@/lib/render/kineticReel';
import {
  BUNDLED_TRACKS,
  decodeUploadedAudio,
  recommendTrackForRecap,
  startAudioPreview,
  type AudioPreviewController,
} from '@/lib/audio/synth';
import { SAMPLE_RECAP_DATA } from '@/lib/templates/sampleData';

const ANIM_OPTIONS: Array<{ id: SceneAnimationStyle; label: string }> = [
  { id: 'bubble-pop', label: 'Bubble Pop' },
  { id: 'echo-split', label: 'Echo Split' },
  { id: 'flash-slam', label: 'Flash Slam' },
  { id: 'y2k-snap', label: 'Y2K Snap' },
  { id: 'crt-boot', label: 'CRT Boot' },
  { id: 'editorial-slide', label: 'Editorial Slide' },
  { id: 'chrome-zoom', label: 'Chrome Zoom' },
  { id: 'receipt-print', label: 'Receipt Print' },
  { id: 'fade-rise', label: 'Subtle Fade' },
];

const TRANSITION_OPTIONS: Array<{ id: TransitionStyle; label: string }> = [
  { id: 'crossfade', label: 'Crossfade' },
  { id: 'slide-left', label: 'Slide Left' },
  { id: 'zoom-in', label: 'Zoom' },
  { id: 'scan-wipe', label: 'Scan Wipe' },
  { id: 'flash-cut', label: 'Camera Flash' },
  { id: 'cut', label: 'Hard Cut' },
];

const KINETIC_ACCENTS = [
  { hex: '#2563EB', label: 'Cobalt' },
  { hex: '#FF4A12', label: 'Signal' },
  { hex: '#84CC16', label: 'Acid' },
  { hex: '#E11D48', label: 'Crimson' },
  { hex: '#D97706', label: 'Amber' },
];

const KINETIC_EFFECT_OPTIONS: Array<{ id: KineticWordEffect; label: string }> = [
  { id: 'toggle', label: 'Toggle Pill' },
  { id: 'align', label: 'Snap Align' },
  { id: 'contrast', label: 'Contrast Split' },
  { id: 'wireframe', label: 'Wireframe Sweep' },
  { id: 'search', label: 'Search Magnifier' },
  { id: 'flow', label: 'Wave Flow' },
  { id: 'pulse', label: 'Sonar Pulse' },
  { id: 'cut', label: 'Razor Cut' },
  { id: 'sound', label: 'Audio Spectrum' },
  { id: 'ship', label: 'Dot Pop' },
];

export function VideoStudioPanel({ ratio }: { ratio: AspectRatio }) {
  const cards = useProjectStore((s) => s.cards);
  const recapData = useProjectStore((s) => s.recapData);
  const video = useProjectStore((s) => s.video);
  const customAudioBuffer = useProjectStore((s) => s.customAudioBuffer);
  const updateVideoConfig = useProjectStore((s) => s.updateVideoConfig);
  const updateKineticConfig = useProjectStore((s) => s.updateKineticConfig);
  const resetKineticConfig = useProjectStore((s) => s.resetKineticConfig);
  const updateVideoScene = useProjectStore((s) => s.updateVideoScene);
  const reorderVideoScenes = useProjectStore((s) => s.reorderVideoScenes);
  const setCustomAudio = useProjectStore((s) => s.setCustomAudio);

  const username = recapData?.profile.username || 'developer';
  const videoMode: VideoMode = video.mode ?? 'cards';
  const kineticConfig = useMemo(
    () => video.kinetic ?? buildDefaultKineticConfig(recapData ?? SAMPLE_RECAP_DATA),
    [video.kinetic, recapData]
  );

  const recommendation = useMemo(
    () => recommendTrackForRecap(recapData ?? SAMPLE_RECAP_DATA),
    [recapData]
  );

  const cardTimeline = useMemo(() => buildTimelineSegments(cards, video), [cards, video]);
  const segments = cardTimeline.segments;
  const totalDurationSec =
    videoMode === 'kinetic'
      ? getKineticTimelineDuration(kineticConfig)
      : cardTimeline.totalDurationSec;

  // Preview canvas + playback state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevBufRef = useRef<HTMLCanvasElement | null>(null);
  const nextBufRef = useRef<HTMLCanvasElement | null>(null);
  const kineticTilesRef = useRef<HTMLCanvasElement[]>([]);
  const videoAudioCtrlRef = useRef<AudioPreviewController | null>(null);
  const auditionCtrlRef = useRef<AudioPreviewController | null>(null);
  const audioFileRef = useRef<HTMLInputElement | null>(null);
  const kineticPortraitRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const currentTimeRef = useRef(0);
  currentTimeRef.current = currentTime;

  const [auditionTrackId, setAuditionTrackId] = useState<BundledTrackId | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<'scenes' | 'intro' | 'audio'>('scenes');

  // Export state
  const [exportProgress, setExportProgress] = useState<VideoExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedVideo, setExportedVideo] = useState<{
    result: VideoExportResult;
    objectUrl: string;
    filename: string;
  } | null>(null);

  const dims = RATIO_DIMENSIONS[ratio];
  const previewW = ratio === '16:9' ? 960 : 640;
  const previewH = Math.round((previewW * dims.height) / dims.width);

  const stopAudition = () => {
    auditionCtrlRef.current?.stop();
    auditionCtrlRef.current = null;
    setAuditionTrackId(null);
  };

  // Cleanup all audio controllers & object URLs on unmount
  useEffect(() => {
    return () => {
      videoAudioCtrlRef.current?.stop();
      auditionCtrlRef.current?.stop();
      if (exportedVideo?.objectUrl) URL.revokeObjectURL(exportedVideo.objectUrl);
    };
  }, [exportedVideo?.objectUrl]);

  // Ensure scratch canvases match preview dimensions
  const getScratchCanvases = () => {
    if (!prevBufRef.current) prevBufRef.current = document.createElement('canvas');
    if (!nextBufRef.current) nextBufRef.current = document.createElement('canvas');
    if (prevBufRef.current.width !== previewW || prevBufRef.current.height !== previewH) {
      prevBufRef.current.width = previewW;
      prevBufRef.current.height = previewH;
    }
    if (nextBufRef.current.width !== previewW || nextBufRef.current.height !== previewH) {
      nextBufRef.current.width = previewW;
      nextBufRef.current.height = previewH;
    }
    return { prevBuf: prevBufRef.current, nextBuf: nextBufRef.current };
  };

  // Prepare kinetic card bento tiles whenever cards/ratio change in kinetic mode
  useEffect(() => {
    if (videoMode !== 'kinetic') return;
    let cancelled = false;
    Promise.all([
      ensureFontsLoaded(),
      preloadCardAssets(cards, sharedAssetCache),
      kineticConfig.portraitUrl
        ? loadImageAsset(kineticConfig.portraitUrl, sharedAssetCache)
        : Promise.resolve(null),
    ]).then(() => {
      if (cancelled) return;
      kineticTilesRef.current = prepareKineticCardTiles(cards, ratio, sharedAssetCache);
    });
    return () => {
      cancelled = true;
    };
  }, [videoMode, cards, ratio, kineticConfig.portraitUrl]);

  // Draw static frame whenever paused or timeline changes
  useEffect(() => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const draw = () => {
      if (cancelled) return;
      const clampedT = Math.min(currentTime, Math.max(0, totalDurationSec - 0.01));
      if (videoMode === 'kinetic') {
        if (kineticTilesRef.current.length === 0) {
          kineticTilesRef.current = prepareKineticCardTiles(cards, ratio, sharedAssetCache);
        }
        renderKineticReelFrameAt(
          ctx,
          kineticConfig,
          previewW,
          previewH,
          clampedT,
          sharedAssetCache,
          kineticTilesRef.current
        );
      } else {
        const { prevBuf, nextBuf } = getScratchCanvases();
        renderTimelineFrameAt(
          ctx,
          prevBuf,
          nextBuf,
          segments,
          video,
          ratio,
          previewW,
          previewH,
          clampedT,
          sharedAssetCache
        );
      }
    };

    draw();
    Promise.all([
      preloadCardAssets(cards, sharedAssetCache),
      ensureFontsLoaded(),
      kineticConfig.portraitUrl
        ? loadImageAsset(kineticConfig.portraitUrl, sharedAssetCache)
        : Promise.resolve(null),
    ]).then(() => {
      if (cancelled) return;
      if (videoMode === 'kinetic') {
        kineticTilesRef.current = prepareKineticCardTiles(cards, ratio, sharedAssetCache);
      }
      draw();
    });
    return () => {
      cancelled = true;
    };
  }, [
    isPlaying,
    currentTime,
    videoMode,
    kineticConfig,
    segments,
    video,
    ratio,
    previewW,
    previewH,
    totalDurationSec,
    cards,
  ]);

  // Video canvas rAF loop (decoupled from audio selection so switching music NEVER restarts or freezes video!)
  useEffect(() => {
    if (!isPlaying || totalDurationSec <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;

    const run = async () => {
      await Promise.all([
        ensureFontsLoaded(),
        preloadCardAssets(cards, sharedAssetCache),
        kineticConfig.portraitUrl
          ? loadImageAsset(kineticConfig.portraitUrl, sharedAssetCache)
          : Promise.resolve(null),
      ]);
      if (cancelled) return;
      if (videoMode === 'kinetic') {
        kineticTilesRef.current = prepareKineticCardTiles(cards, ratio, sharedAssetCache);
      }

      const startOffset = currentTimeRef.current >= totalDurationSec - 0.1 ? 0 : currentTimeRef.current;
      const startPerf = performance.now() - startOffset * 1000;
      const { prevBuf, nextBuf } = getScratchCanvases();
      let lastUiUpdate = 0;

      const drawAt = (t: number) => {
        if (videoMode === 'kinetic') {
          renderKineticReelFrameAt(
            ctx,
            kineticConfig,
            previewW,
            previewH,
            t,
            sharedAssetCache,
            kineticTilesRef.current
          );
        } else {
          renderTimelineFrameAt(
            ctx,
            prevBuf,
            nextBuf,
            segments,
            video,
            ratio,
            previewW,
            previewH,
            t,
            sharedAssetCache
          );
        }
      };

      const tick = (now: number) => {
        if (cancelled) return;
        const t = (now - startPerf) / 1000;
        if (t >= totalDurationSec) {
          drawAt(totalDurationSec - 0.01);
          setCurrentTime(totalDurationSec);
          setIsPlaying(false);
          return;
        }

        drawAt(t);

        if (now - lastUiUpdate > 80) {
          lastUiUpdate = now;
          setCurrentTime(t);
        }
        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    };

    run();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, videoMode, kineticConfig, segments, totalDurationSec, ratio, previewW, previewH, cards]);

  // REACTIVE LIVE AUDIO HOT-SWAP:
  // Whenever the user changes soundtrack, toggles Mute, or uploads custom audio while the video is playing,
  // the audio switches live in real time without pausing or restarting!
  useEffect(() => {
    if (!isPlaying) {
      videoAudioCtrlRef.current?.stop();
      videoAudioCtrlRef.current = null;
      return;
    }

    // Stop any standalone audition track so two tracks never play on top of each other
    stopAudition();

    let cancelled = false;
    videoAudioCtrlRef.current?.stop();
    videoAudioCtrlRef.current = null;

    startAudioPreview({
      trackId: video.audio.trackId,
      customBuffer: customAudioBuffer,
      volume: video.audio.volume,
      muted: video.audio.muted,
      durationSec: Math.max(totalDurationSec + 5, 45),
      offsetSec: currentTimeRef.current,
    }).then((ctrl) => {
      if (cancelled) {
        ctrl?.stop();
        return;
      }
      videoAudioCtrlRef.current = ctrl;
    });

    return () => {
      cancelled = true;
      videoAudioCtrlRef.current?.stop();
      videoAudioCtrlRef.current = null;
    };
  }, [isPlaying, video.audio.trackId, video.audio.muted, customAudioBuffer, totalDurationSec]);

  // Standalone track audition play/stop directly from each soundtrack button!
  const handleToggleTrackAudition = async (trackId: BundledTrackId) => {
    // If clicking stop on the currently auditioning track
    if (auditionTrackId === trackId) {
      stopAudition();
      return;
    }

    // Select this track too so it's ready for video export
    updateVideoConfig({ audio: { ...video.audio, trackId, muted: false } });

    // If the video itself is currently playing, the reactive audio useEffect above hot-swaps automatically!
    if (isPlaying) return;

    stopAudition();
    if (trackId === 'none') return;

    setAuditionTrackId(trackId);
    const ctrl = await startAudioPreview({
      trackId,
      customBuffer: customAudioBuffer,
      volume: video.audio.volume,
      muted: false,
      durationSec: 20,
    });
    if (!ctrl) {
      setAuditionTrackId(null);
      return;
    }
    auditionCtrlRef.current = ctrl;
  };

  const handleSelectTrackRow = (trackId: BundledTrackId) => {
    updateVideoConfig({ audio: { ...video.audio, trackId, muted: false } });
    if (trackId === 'none') {
      stopAudition();
      return;
    }
    // If video is paused, auto-audition the newly clicked track so user gets instant sound feedback!
    if (!isPlaying) {
      handleToggleTrackAudition(trackId);
    }
  };

  const handleTogglePlay = () => {
    stopAudition();
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentTime >= totalDurationSec - 0.1) setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const handleAudioUpload = async (file: File) => {
    setAudioError(null);
    try {
      const buf = await decodeUploadedAudio(file);
      setCustomAudio(file.name, buf);
      // Audition uploaded track immediately if video is paused
      if (!isPlaying) {
        stopAudition();
        setAuditionTrackId('custom');
        const ctrl = await startAudioPreview({
          trackId: 'custom',
          customBuffer: buf,
          volume: video.audio.volume,
          muted: false,
          durationSec: 20,
        });
        auditionCtrlRef.current = ctrl;
      }
    } catch {
      setAudioError('Could not decode this audio file. Try an MP3, WAV, M4A, or OGG file.');
    }
  };

  const handleExportVideo = async () => {
    setIsPlaying(false);
    stopAudition();
    videoAudioCtrlRef.current?.stop();
    setExportError(null);
    if (exportedVideo?.objectUrl) {
      URL.revokeObjectURL(exportedVideo.objectUrl);
      setExportedVideo(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await exportRecapVideo({
        cards,
        video,
        ratio,
        customAudioBuffer,
        recapData,
        signal: controller.signal,
        onProgress: (p) => setExportProgress(p),
      });
      const filename = buildVideoFilename(username, ratio, result.ext, videoMode);
      const objectUrl = URL.createObjectURL(result.blob);
      setExportedVideo({ result, objectUrl, filename });
      triggerBlobDownload(result.blob, filename);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Video export failed.');
    } finally {
      setExportProgress(null);
      abortRef.current = null;
    }
  };

  const handleShareVideo = async (dest: 'native' | 'x' | 'linkedin') => {
    if (!exportedVideo) return;
    if (dest === 'native') {
      const ok = await tryNativeShareFile(
        exportedVideo.result.blob,
        exportedVideo.filename,
        `My 2026 GitHub Recap (@${username})`,
        `Check out my 2026 developer year in review built with My Recaps.`
      );
      if (!ok) triggerBlobDownload(exportedVideo.result.blob, exportedVideo.filename);
    } else if (dest === 'x') {
      openXShareIntent(username);
    } else {
      openLinkedInShareIntent();
    }
  };

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
      {/* LEFT / CENTER: Video Stage & Transport Controls */}
      <div className="lg:col-span-8 bg-[#141413] text-[#F1EEE7] flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
        <div className="flex-1 flex items-center justify-center">
          <div
            className="relative bg-black shadow-2xl"
            style={{
              aspectRatio: `${dims.width} / ${dims.height}`,
              width: ratio === '16:9' ? 'min(100%, 760px)' : ratio === '1:1' ? 'min(100%, 480px)' : 'min(100%, 410px)',
              maxHeight: 'calc(100vh - 300px)',
            }}
          >
            <canvas ref={canvasRef} width={previewW} height={previewH} className="block w-full h-full" />
          </div>
        </div>

        {/* Transport & Export Bar */}
        <div className="mt-5 max-w-2xl w-full mx-auto space-y-3 bg-[#1E1E1C] border border-[rgba(241,238,231,0.12)] rounded-[10px] p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={totalDurationSec <= 0 || exportProgress !== null}
              aria-label={isPlaying ? 'Pause video preview' : 'Play video preview'}
              className="btn-primary w-10 h-10 flex items-center justify-center shrink-0"
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            </button>

            <input
              type="range"
              min={0}
              max={Math.max(0.1, totalDurationSec)}
              step={0.05}
              value={Math.min(currentTime, totalDurationSec)}
              onChange={(e) => {
                setIsPlaying(false);
                setCurrentTime(Number(e.target.value));
              }}
              aria-label="Video timeline scrubber"
              className="flex-1 accent-[#FF4A12]"
            />

            <span className="font-mono-ui text-[12px] text-[#C9C5BC] shrink-0">
              {currentTime.toFixed(1)}s / {totalDurationSec.toFixed(1)}s
            </span>
          </div>

          {exportProgress ? (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-[12px] font-mono-ui">
                <span className="inline-flex items-center gap-2 text-[#D6FF38]">
                  <Loader2 size={14} className="animate-spin" />
                  {exportProgress.message}
                </span>
                <div className="flex items-center gap-3">
                  <span>{exportProgress.percent}%</span>
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="text-[#F87171] hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              </div>
              <div className="w-full h-2 bg-[#2B2B28] overflow-hidden rounded-full">
                <div
                  className="h-full bg-[#FF4A12] transition-[width] duration-150"
                  style={{ width: `${exportProgress.percent}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-[12px] text-[#A8A49B] font-mono-ui">
                {dims.width}×{dims.height} · 30fps ·{' '}
                {video.audio.muted || video.audio.trackId === 'none'
                  ? 'Silent'
                  : video.audio.trackId === 'custom'
                    ? video.audio.customFileName || 'Custom audio'
                    : BUNDLED_TRACKS.find((t) => t.id === video.audio.trackId)?.name ?? 'Audio on'}
              </div>
              <button
                type="button"
                onClick={handleExportVideo}
                disabled={totalDurationSec <= 0}
                className="btn-primary h-10 px-5 text-[13px] inline-flex items-center gap-2"
              >
                <Film size={15} />
                Export smooth recap video
              </button>
            </div>
          )}

          {exportError && (
            <div className="text-[12px] text-[#FCA5A5] bg-[#3B1313] border border-[#991B1B] rounded-[6px] p-3">
              {exportError}
            </div>
          )}

          {exportedVideo && (
            <div className="border-t border-[rgba(241,238,231,0.14)] pt-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[12px] font-mono-ui text-[#A8F0C6] truncate">
                  Ready: {exportedVideo.filename} ({(exportedVideo.result.blob.size / 1024 / 1024).toFixed(2)} MB)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(exportedVideo.objectUrl);
                    setExportedVideo(null);
                  }}
                  aria-label="Dismiss exported preview"
                  className="text-[#A8A49B] hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(exportedVideo.result.blob, exportedVideo.filename)}
                  className="btn-dark h-9 px-3 text-[12px] inline-flex items-center gap-1.5"
                >
                  <Download size={13} />
                  Download again
                </button>
                <button
                  type="button"
                  onClick={() => handleShareVideo('native')}
                  className="btn-dark h-9 px-3 text-[12px] inline-flex items-center gap-1.5"
                >
                  <Share2 size={13} />
                  Share file
                </button>
                <button
                  type="button"
                  onClick={() => handleShareVideo('linkedin')}
                  className="btn-dark h-9 px-3 text-[12px]"
                >
                  Post on LinkedIn
                </button>
                <button
                  type="button"
                  onClick={() => handleShareVideo('x')}
                  className="btn-dark h-9 px-3 text-[12px]"
                >
                  Post on X
                </button>
              </div>
              <p className="text-[11px] text-[#86827A]">
                LinkedIn and X web composers do not permit automatic video attachment. Your file is already downloaded — attach it directly in the post window.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Video Mode Switcher + Timeline / Kinetic Editor & Music Inspector */}
      <div className="lg:col-span-4 bg-[#F1EEE7] text-[#121211] border-l border-[rgba(18,18,17,0.14)] flex flex-col min-h-0">
        {/* Video Style Switch: Card Slideshow vs Kinetic Motion Reel */}
        <div className="p-2.5 bg-[#E6E2D9] border-b border-[rgba(18,18,17,0.14)] shrink-0">
          <div className="grid grid-cols-2 gap-1 bg-[#DAD5CA] p-1 rounded-[7px]">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentTime(0);
                updateVideoConfig({ mode: 'cards' });
              }}
              className={`h-8 px-2 text-[12px] font-medium rounded-[5px] transition-colors ${
                videoMode === 'cards'
                  ? 'bg-[#121211] text-[#F1EEE7]'
                  : 'text-[#4B4944] hover:text-[#121211]'
              }`}
            >
              Card Slideshow
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentTime(0);
                updateVideoConfig({ mode: 'kinetic' });
              }}
              className={`h-8 px-2 text-[12px] font-medium rounded-[5px] transition-colors ${
                videoMode === 'kinetic'
                  ? 'bg-[#121211] text-[#F1EEE7]'
                  : 'text-[#4B4944] hover:text-[#121211]'
              }`}
            >
              Kinetic Motion Reel
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 border-b border-[rgba(18,18,17,0.14)] bg-[#E6E2D9] shrink-0">
          {(
            [
              ['scenes', videoMode === 'kinetic' ? 'Motion & Words' : 'Scenes'],
              ['intro', videoMode === 'kinetic' ? 'Copy & Stats' : 'Intro / Outro'],
              ['audio', 'Music'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRightTab(id)}
              className={`h-10 text-[12.5px] font-medium border-b-2 transition-colors ${
                rightTab === id
                  ? 'border-[#FF4A12] bg-[#F1EEE7] text-[#121211]'
                  : 'border-transparent text-[#4B4944]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-4">
          {/* SCENES TAB (or Kinetic Motion & Words when in Kinetic Reel mode) */}
          {rightTab === 'scenes' && videoMode === 'kinetic' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] text-[#4B4944]">
                  Kinetic typography reel synced with your bento card wall.
                </p>
                <button
                  type="button"
                  onClick={resetKineticConfig}
                  className="btn-secondary h-7 px-2 text-[11px] inline-flex items-center gap-1 shrink-0"
                >
                  <RotateCcw size={11} />
                  Reset
                </button>
              </div>

              {/* Accent Color Picker + Presets */}
              <div className="bg-white border border-[rgba(18,18,17,0.16)] rounded-[8px] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">Signature dot &amp; fill color</span>
                  <input
                    type="color"
                    aria-label="Kinetic accent color"
                    value={kineticConfig.accentColor}
                    onChange={(e) => updateKineticConfig({ accentColor: e.target.value })}
                    className="w-7 h-7 rounded cursor-pointer border border-black/20"
                  />
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {KINETIC_ACCENTS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => updateKineticConfig({ accentColor: c.hex })}
                      className={`h-8 rounded-[5px] border text-[10px] font-mono-ui flex items-center justify-center gap-1 ${
                        kineticConfig.accentColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'border-[#121211] bg-[#E6E2D9] font-semibold'
                          : 'border-[rgba(18,18,17,0.14)] bg-white'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme & Pacing */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Reel palette</label>
                  <select
                    value={kineticConfig.theme}
                    onChange={(e) => updateKineticConfig({ theme: e.target.value as KineticTheme })}
                    className="w-full h-9 px-2 bg-white border border-[rgba(18,18,17,0.2)] rounded text-[12px]"
                  >
                    <option value="studio-classic">Studio Classic</option>
                    <option value="noir-cobalt">High Contrast</option>
                    <option value="warm-ink">Warm Ivory Ink</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Pacing</label>
                  <select
                    value={kineticConfig.pacing}
                    onChange={(e) => updateKineticConfig({ pacing: e.target.value as KineticPacing })}
                    className="w-full h-9 px-2 bg-white border border-[rgba(18,18,17,0.2)] rounded text-[12px]"
                  >
                    <option value="snappy">Snappy (faster cuts)</option>
                    <option value="standard">Standard (~25s)</option>
                    <option value="chill">Relaxed</option>
                  </select>
                </div>
              </div>

              {video.audio.trackId !== 'kinetic-marimba' && (
                <button
                  type="button"
                  onClick={() =>
                    updateVideoConfig({ audio: { ...video.audio, trackId: 'kinetic-marimba', muted: false } })
                  }
                  className="btn-secondary w-full h-9 text-[12px] inline-flex items-center justify-center gap-1.5"
                >
                  <Music size={13} />
                  Switch audio to Kinetic Marimba (120 BPM)
                </button>
              )}

              {/* Editable 10-Word Kinetic Play Sequence */}
              <div className="space-y-2">
                <div className="text-[12px] font-semibold">Kinetic word sequence ({kineticConfig.kineticWords.length} beats)</div>
                <div className="space-y-1.5">
                  {kineticConfig.kineticWords.map((kw, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-white border border-[rgba(18,18,17,0.14)] rounded-[6px] grid grid-cols-12 gap-1.5 items-center"
                    >
                      <span className="col-span-1 font-mono-ui text-[10px] text-[#78746C] text-center">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={kw.word}
                        maxLength={16}
                        onChange={(e) => {
                          const next = [...kineticConfig.kineticWords];
                          next[idx] = { ...kw, word: e.target.value };
                          updateKineticConfig({ kineticWords: next });
                        }}
                        className="col-span-4 h-7 px-1.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded text-[11.5px] font-medium"
                      />
                      <input
                        type="text"
                        value={kw.category}
                        maxLength={16}
                        onChange={(e) => {
                          const next = [...kineticConfig.kineticWords];
                          next[idx] = { ...kw, category: e.target.value };
                          updateKineticConfig({ kineticWords: next });
                        }}
                        className="col-span-3 h-7 px-1.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded text-[10.5px] font-mono-ui"
                      />
                      <select
                        value={kw.effect}
                        onChange={(e) => {
                          const next = [...kineticConfig.kineticWords];
                          next[idx] = { ...kw, effect: e.target.value as KineticWordEffect };
                          updateKineticConfig({ kineticWords: next });
                        }}
                        className="col-span-4 h-7 px-1 bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded text-[10.5px]"
                      >
                        {KINETIC_EFFECT_OPTIONS.map((ef) => (
                          <option key={ef.id} value={ef.id}>
                            {ef.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {rightTab === 'scenes' && videoMode === 'cards' && (
            <div className="space-y-3">
              <p className="text-[12px] text-[#4B4944]">
                Choose which recap cards appear, reorder them, and set duration, motion style, and transitions.
              </p>
              {video.scenes.map((scene, idx) => {
                const card = cards.find((c) => c.id === scene.cardId);
                if (!card) return null;
                return (
                  <div
                    key={scene.id}
                    className={`p-3 rounded-[8px] border space-y-2.5 ${
                      scene.enabled
                        ? 'bg-white border-[rgba(18,18,17,0.18)]'
                        : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.1)] opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-[13px] font-semibold cursor-pointer min-w-0">
                        <input
                          type="checkbox"
                          checked={scene.enabled}
                          onChange={(e) => updateVideoScene(scene.id, { enabled: e.target.checked })}
                          className="w-4 h-4 accent-[#FF4A12]"
                        />
                        <span className="truncate">
                          {idx + 1}. {card.title}
                        </span>
                      </label>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => reorderVideoScenes(idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label="Move scene earlier"
                          className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#E6E2D9] disabled:opacity-30"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => reorderVideoScenes(idx, idx + 1)}
                          disabled={idx === video.scenes.length - 1}
                          aria-label="Move scene later"
                          className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#E6E2D9] disabled:opacity-30"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </div>

                    {scene.enabled && (
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div>
                          <label className="text-[11px] text-[#4B4944] block mb-0.5">
                            Duration ({scene.durationSec}s)
                          </label>
                          <input
                            type="range"
                            min={2}
                            max={7}
                            step={0.5}
                            value={scene.durationSec}
                            onChange={(e) =>
                              updateVideoScene(scene.id, { durationSec: Number(e.target.value) })
                            }
                            className="w-full accent-[#FF4A12]"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-[#4B4944] block mb-0.5">Motion</label>
                          <select
                            value={scene.animationStyle}
                            onChange={(e) =>
                              updateVideoScene(scene.id, {
                                animationStyle: e.target.value as SceneAnimationStyle,
                              })
                            }
                            className="w-full h-8 px-1.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[11px]"
                          >
                            {ANIM_OPTIONS.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] text-[#4B4944] block mb-0.5">Transition</label>
                          <select
                            value={scene.transitionIn}
                            onChange={(e) =>
                              updateVideoScene(scene.id, {
                                transitionIn: e.target.value as TransitionStyle,
                              })
                            }
                            className="w-full h-8 px-1.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[11px]"
                          >
                            {TRANSITION_OPTIONS.map((tr) => (
                              <option key={tr.id} value={tr.id}>
                                {tr.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* KINETIC COPY & STATS TAB */}
          {rightTab === 'intro' && videoMode === 'kinetic' && (
            <div className="space-y-3.5">
              <div className="bg-white border border-[rgba(18,18,17,0.16)] rounded-[8px] p-3 space-y-2.5">
                <div className="text-[12px] font-semibold">Opening intro &amp; name</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4B4944] block">Greeting</label>
                    <input
                      type="text"
                      value={kineticConfig.greeting}
                      onChange={(e) => updateKineticConfig({ greeting: e.target.value })}
                      className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4B4944] block">Prefix</label>
                    <input
                      type="text"
                      value={kineticConfig.introPrefix}
                      onChange={(e) => updateKineticConfig({ introPrefix: e.target.value })}
                      className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Display name</label>
                  <input
                    type="text"
                    value={kineticConfig.displayName}
                    onChange={(e) => updateKineticConfig({ displayName: e.target.value })}
                    className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Role / stats line</label>
                  <input
                    type="text"
                    value={kineticConfig.roleLine}
                    onChange={(e) => updateKineticConfig({ roleLine: e.target.value })}
                    className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Colored highlight</label>
                  <input
                    type="text"
                    value={kineticConfig.roleHighlight}
                    onChange={(e) => updateKineticConfig({ roleHighlight: e.target.value })}
                    className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                  />
                </div>
              </div>

              <div className="bg-white border border-[rgba(18,18,17,0.16)] rounded-[8px] p-3 space-y-2.5">
                <div className="text-[12px] font-semibold">Liquid-fill hero stat</div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4B4944] block">Big number</label>
                    <input
                      type="text"
                      value={kineticConfig.heroStatNumber}
                      onChange={(e) => updateKineticConfig({ heroStatNumber: e.target.value })}
                      className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px] font-mono-ui"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4B4944] block">Sub-range</label>
                    <input
                      type="text"
                      value={kineticConfig.heroStatRange}
                      onChange={(e) => updateKineticConfig({ heroStatRange: e.target.value })}
                      className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px] font-mono-ui"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Stat label</label>
                  <input
                    type="text"
                    value={kineticConfig.heroStatLabel}
                    onChange={(e) => updateKineticConfig({ heroStatLabel: e.target.value })}
                    className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                  />
                </div>
              </div>

              <div className="bg-white border border-[rgba(18,18,17,0.16)] rounded-[8px] p-3 space-y-2.5">
                <div className="text-[12px] font-semibold">Stage ticker &amp; card wall outro</div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Stages (comma-separated)</label>
                  <input
                    type="text"
                    value={kineticConfig.stages.join(', ')}
                    onChange={(e) =>
                      updateKineticConfig({
                        stages: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4B4944] block">Wall count</label>
                    <input
                      type="number"
                      min={1}
                      value={kineticConfig.wallTargetCount}
                      onChange={(e) =>
                        updateKineticConfig({ wallTargetCount: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px] font-mono-ui"
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-[11px] text-[#4B4944] block">Wall counter label</label>
                    <input
                      type="text"
                      value={kineticConfig.wallCountLabel}
                      onChange={(e) => updateKineticConfig({ wallCountLabel: e.target.value })}
                      className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px] font-mono-ui"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Closing headline</label>
                  <input
                    type="text"
                    value={kineticConfig.closingLine}
                    onChange={(e) => updateKineticConfig({ closingLine: e.target.value })}
                    className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#4B4944] block">Outro profile link</label>
                  <input
                    type="text"
                    value={kineticConfig.outroUrl}
                    onChange={(e) => updateKineticConfig({ outroUrl: e.target.value })}
                    className="w-full h-8 px-2 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[12px] font-mono-ui"
                  />
                </div>

                {/* Portrait photo upload for Act 6 vignette */}
                <div className="pt-1 flex items-center gap-2">
                  <input
                    ref={kineticPortraitRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          updateKineticConfig({ portraitUrl: reader.result });
                        }
                      };
                      reader.readAsDataURL(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => kineticPortraitRef.current?.click()}
                    className="btn-secondary flex-1 h-9 px-2.5 text-[12px] inline-flex items-center justify-center gap-1.5"
                  >
                    <ImagePlus size={14} />
                    {kineticConfig.portraitUrl ? 'Replace outro portrait' : 'Upload outro portrait'}
                  </button>
                  {kineticConfig.portraitUrl && (
                    <button
                      type="button"
                      onClick={() => updateKineticConfig({ portraitUrl: null })}
                      className="btn-secondary h-9 px-2.5 text-[11px] text-[#B91C1C]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* INTRO / OUTRO TAB (Card Slideshow mode) */}
          {rightTab === 'intro' && videoMode === 'cards' && (
            <div className="space-y-5">
              <div className="p-3.5 bg-white border border-[rgba(18,18,17,0.16)] rounded-[8px] space-y-3">
                <label className="flex items-center justify-between text-[13px] font-semibold cursor-pointer">
                  <span>Opening intro scene</span>
                  <input
                    type="checkbox"
                    checked={video.intro.enabled}
                    onChange={(e) =>
                      updateVideoConfig({ intro: { ...video.intro, enabled: e.target.checked } })
                    }
                    className="w-4 h-4 accent-[#FF4A12]"
                  />
                </label>
                {video.intro.enabled && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#4B4944] block">Intro headline</label>
                      <input
                        type="text"
                        value={video.intro.headline}
                        onChange={(e) =>
                          updateVideoConfig({ intro: { ...video.intro, headline: e.target.value } })
                        }
                        className="w-full h-9 px-2.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[13px]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#4B4944] block">Intro subline</label>
                      <input
                        type="text"
                        value={video.intro.subline}
                        onChange={(e) =>
                          updateVideoConfig({ intro: { ...video.intro, subline: e.target.value } })
                        }
                        className="w-full h-9 px-2.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[13px] font-mono-ui"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="p-3.5 bg-white border border-[rgba(18,18,17,0.16)] rounded-[8px] space-y-3">
                <label className="flex items-center justify-between text-[13px] font-semibold cursor-pointer">
                  <span>Closing outro scene</span>
                  <input
                    type="checkbox"
                    checked={video.outro.enabled}
                    onChange={(e) =>
                      updateVideoConfig({ outro: { ...video.outro, enabled: e.target.checked } })
                    }
                    className="w-4 h-4 accent-[#FF4A12]"
                  />
                </label>
                {video.outro.enabled && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#4B4944] block">Outro headline</label>
                      <input
                        type="text"
                        value={video.outro.headline}
                        onChange={(e) =>
                          updateVideoConfig({ outro: { ...video.outro, headline: e.target.value } })
                        }
                        className="w-full h-9 px-2.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[13px]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[#4B4944] block">Outro subline</label>
                      <input
                        type="text"
                        value={video.outro.subline}
                        onChange={(e) =>
                          updateVideoConfig({ outro: { ...video.outro, subline: e.target.value } })
                        }
                        className="w-full h-9 px-2.5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.18)] rounded text-[13px] font-mono-ui"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* AUDIO / MUSIC TAB — 7 Open-Source Y2K Tracks + Per-Track Play Button + Live Hot-Swap! */}
          {rightTab === 'audio' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold inline-flex items-center gap-1.5">
                  <Music size={15} />
                  Y2K Soundtracks (CC0)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopAudition();
                    updateVideoConfig({ audio: { ...video.audio, muted: !video.audio.muted } });
                  }}
                  className="btn-secondary h-8 px-2.5 text-[12px] inline-flex items-center gap-1.5"
                >
                  {video.audio.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  {video.audio.muted ? 'Muted' : 'Audio on'}
                </button>
              </div>

              <p className="text-[11.5px] text-[#4B4944] leading-snug">
                Click any track to select &amp; preview immediately. If your video is already playing, the soundtrack switches live.
              </p>

              {/* Volume Control right near the top for easy adjustment while auditioning */}
              <div className="space-y-1 bg-[#E6E2D9]/80 rounded-[6px] px-3 py-2">
                <label className="text-[12px] flex justify-between">
                  <span className="font-medium">Volume</span>
                  <span className="font-mono-ui">{Math.round(video.audio.volume * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(video.audio.volume * 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value) / 100;
                    updateVideoConfig({ audio: { ...video.audio, volume: v } });
                    videoAudioCtrlRef.current?.setVolume(v);
                    auditionCtrlRef.current?.setVolume(v);
                  }}
                  className="w-full accent-[#FF4A12]"
                />
              </div>

              {/* Silent option + 7 Original Royalty-Free Y2K Tracks with Per-Track Play/Stop Buttons */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectTrackRow('none')}
                  className={`w-full p-2.5 rounded-[6px] border text-left text-[12.5px] transition-colors ${
                    video.audio.trackId === 'none'
                      ? 'bg-white border-[#FF4A12] font-semibold'
                      : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.14)] hover:bg-white'
                  }`}
                >
                  No music (export silent video)
                  <div className="text-[11px] text-[#4B4944] font-normal">
                    Add trending music later in Instagram, YouTube Shorts, or LinkedIn.
                  </div>
                </button>

                {BUNDLED_TRACKS.map((tr) => {
                  const isSelected = video.audio.trackId === tr.id;
                  const isAuditioning =
                    auditionTrackId === tr.id || (isPlaying && isSelected && !video.audio.muted);
                  const isRecommended = recommendation.trackId === tr.id;

                  return (
                    <div
                      key={tr.id}
                      onClick={() => handleSelectTrackRow(tr.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectTrackRow(tr.id);
                        }
                      }}
                      className={`w-full p-2.5 rounded-[6px] border flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-white border-[#FF4A12] ring-1 ring-[#FF4A12]/40'
                          : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.14)] hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[12.5px] font-semibold truncate">{tr.name}</span>
                          <span className="font-mono-ui text-[10px] text-[#4B4944]">{tr.bpm} BPM</span>
                          {isRecommended && (
                            <span
                              title={recommendation.reason}
                              className="text-[10px] font-mono-ui text-[#15803D] bg-[#ECFDF5] px-1.5 py-0.5 rounded"
                            >
                              Auto-matched
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#4B4944] truncate">{tr.vibe}</div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isPlaying && isSelected) {
                            setIsPlaying(false);
                          } else {
                            handleToggleTrackAudition(tr.id);
                          }
                        }}
                        aria-label={isAuditioning ? `Stop ${tr.name}` : `Preview ${tr.name}`}
                        className={`w-8 h-8 rounded-[5px] flex items-center justify-center shrink-0 border transition-colors ${
                          isAuditioning
                            ? 'bg-[#FF4A12] text-[#121211] border-[#121211]'
                            : 'bg-[#F1EEE7] text-[#121211] border-[rgba(18,18,17,0.2)] hover:bg-[#121211] hover:text-[#F1EEE7]'
                        }`}
                      >
                        {isAuditioning ? <Square size={12} fill="currentColor" /> : <Play size={13} />}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Custom Audio Upload + Direct Preview Button */}
              <div className="pt-3 border-t border-[rgba(18,18,17,0.14)] space-y-2">
                <div className="text-[13px] font-semibold">Upload your own audio</div>
                <input
                  ref={audioFileRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAudioUpload(f);
                    e.target.value = '';
                  }}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => audioFileRef.current?.click()}
                    className="btn-secondary flex-1 h-10 px-3 text-[12.5px] inline-flex items-center justify-center gap-2 min-w-0"
                  >
                    <Upload size={14} className="shrink-0" />
                    <span className="truncate">
                      {video.audio.customFileName ? `Replace (${video.audio.customFileName})` : 'Choose MP3 / WAV / M4A'}
                    </span>
                  </button>
                  {customAudioBuffer && (
                    <button
                      type="button"
                      onClick={() => handleToggleTrackAudition('custom')}
                      aria-label={auditionTrackId === 'custom' ? 'Stop custom audio' : 'Preview custom audio'}
                      className={`w-10 h-10 rounded-[6px] flex items-center justify-center shrink-0 border ${
                        auditionTrackId === 'custom'
                          ? 'bg-[#FF4A12] text-[#121211] border-[#121211]'
                          : 'bg-white border-[rgba(18,18,17,0.22)]'
                      }`}
                    >
                      {auditionTrackId === 'custom' ? <Square size={13} fill="currentColor" /> : <Play size={14} />}
                    </button>
                  )}
                </div>
                {audioError && <p className="text-[12px] text-[#B91C1C]">{audioError}</p>}
                <p className="text-[11px] text-[#78746C] leading-relaxed">
                  All 7 bundled tracks are synthesized originally in-browser under CC0 with zero copyright restrictions. You are responsible for rights to any personal audio file you upload; files never leave your browser.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
