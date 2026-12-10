import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Film,
  Loader2,
  Music,
  Pause,
  Play,
  Share2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  RATIO_DIMENSIONS,
  type AspectRatio,
  type BundledTrackId,
  type SceneAnimationStyle,
  type TransitionStyle,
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
import { preloadCardAssets, sharedAssetCache } from '@/lib/render/engine';
import {
  BUNDLED_TRACKS,
  decodeUploadedAudio,
  startAudioPreview,
  type AudioPreviewController,
} from '@/lib/audio/synth';

const ANIM_OPTIONS: Array<{ id: SceneAnimationStyle; label: string }> = [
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

export function VideoStudioPanel({ ratio }: { ratio: AspectRatio }) {
  const cards = useProjectStore((s) => s.cards);
  const recapData = useProjectStore((s) => s.recapData);
  const video = useProjectStore((s) => s.video);
  const customAudioBuffer = useProjectStore((s) => s.customAudioBuffer);
  const updateVideoConfig = useProjectStore((s) => s.updateVideoConfig);
  const updateVideoScene = useProjectStore((s) => s.updateVideoScene);
  const reorderVideoScenes = useProjectStore((s) => s.reorderVideoScenes);
  const setCustomAudio = useProjectStore((s) => s.setCustomAudio);

  const username = recapData?.profile.username || 'developer';
  const { segments, totalDurationSec } = useMemo(
    () => buildTimelineSegments(cards, video),
    [cards, video]
  );

  // Preview canvas + playback state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevBufRef = useRef<HTMLCanvasElement | null>(null);
  const nextBufRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtrlRef = useRef<AudioPreviewController | null>(null);
  const audioFileRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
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

  // Cleanup exported object URL & audio preview on unmount
  useEffect(() => {
    return () => {
      audioCtrlRef.current?.stop();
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
        Math.min(currentTime, Math.max(0, totalDurationSec - 0.01)),
        sharedAssetCache
      );
    };

    draw();
    Promise.all([ensureFontsLoaded(), preloadCardAssets(cards, sharedAssetCache)]).then(draw);
    return () => {
      cancelled = true;
    };
  }, [isPlaying, currentTime, segments, video, ratio, previewW, previewH, totalDurationSec, cards]);

  // Smooth requestAnimationFrame preview playback synced with Web Audio
  useEffect(() => {
    if (!isPlaying || totalDurationSec <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;

    const run = async () => {
      await Promise.all([ensureFontsLoaded(), preloadCardAssets(cards, sharedAssetCache)]);
      if (cancelled) return;

      const startOffset = currentTime >= totalDurationSec - 0.1 ? 0 : currentTime;
      const startPerf = performance.now() - startOffset * 1000;

      audioCtrlRef.current?.stop();
      audioCtrlRef.current = await startAudioPreview({
        trackId: video.audio.trackId,
        customBuffer: customAudioBuffer,
        volume: video.audio.volume,
        muted: video.audio.muted,
        durationSec: totalDurationSec,
      });

      const { prevBuf, nextBuf } = getScratchCanvases();
      let lastUiUpdate = 0;

      const tick = (now: number) => {
        if (cancelled) return;
        const t = (now - startPerf) / 1000;
        if (t >= totalDurationSec) {
          renderTimelineFrameAt(
            ctx,
            prevBuf,
            nextBuf,
            segments,
            video,
            ratio,
            previewW,
            previewH,
            totalDurationSec - 0.01,
            sharedAssetCache
          );
          setCurrentTime(totalDurationSec);
          setIsPlaying(false);
          audioCtrlRef.current?.stop();
          return;
        }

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
      audioCtrlRef.current?.stop();
    };
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      audioCtrlRef.current?.stop();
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
    } catch {
      setAudioError('Could not decode this audio file. Try an MP3, WAV, M4A, or OGG file.');
    }
  };

  const handleExportVideo = async () => {
    setIsPlaying(false);
    audioCtrlRef.current?.stop();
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
        signal: controller.signal,
        onProgress: (p) => setExportProgress(p),
      });
      const filename = buildVideoFilename(username, ratio, result.ext);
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

          {/* Export progress OR Export button */}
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
                {video.audio.muted || video.audio.trackId === 'none' ? 'Silent' : 'With audio'}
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

      {/* RIGHT: Timeline, Intro/Outro & Audio Inspector */}
      <div className="lg:col-span-4 bg-[#F1EEE7] text-[#121211] border-l border-[rgba(18,18,17,0.14)] flex flex-col min-h-0">
        <div className="grid grid-cols-3 border-b border-[rgba(18,18,17,0.14)] bg-[#E6E2D9] shrink-0">
          {(
            [
              ['scenes', 'Scenes'],
              ['intro', 'Intro / Outro'],
              ['audio', 'Music'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRightTab(id)}
              className={`h-11 text-[13px] font-medium border-b-2 transition-colors ${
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
          {/* SCENES TAB */}
          {rightTab === 'scenes' && (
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

          {/* INTRO / OUTRO TAB */}
          {rightTab === 'intro' && (
            <div className="space-y-5">
              {/* Intro */}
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

              {/* Outro */}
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

          {/* AUDIO / MUSIC TAB */}
          {rightTab === 'audio' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold inline-flex items-center gap-1.5">
                  <Music size={15} />
                  Soundtrack
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateVideoConfig({ audio: { ...video.audio, muted: !video.audio.muted } })
                  }
                  className="btn-secondary h-8 px-2.5 text-[12px] inline-flex items-center gap-1.5"
                >
                  {video.audio.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  {video.audio.muted ? 'Muted' : 'Audio on'}
                </button>
              </div>

              {/* Silent option + Original Bundled Synth Loops */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    updateVideoConfig({ audio: { ...video.audio, trackId: 'none' } })
                  }
                  className={`w-full p-2.5 rounded-[6px] border text-left text-[13px] ${
                    video.audio.trackId === 'none'
                      ? 'bg-white border-[#FF4A12] font-semibold'
                      : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.14)]'
                  }`}
                >
                  No music (export silent video)
                  <div className="text-[11px] text-[#4B4944] font-normal">
                    Add trending music later in Instagram, YouTube Shorts, or LinkedIn.
                  </div>
                </button>

                {BUNDLED_TRACKS.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() =>
                      updateVideoConfig({
                        audio: { ...video.audio, trackId: tr.id as BundledTrackId, muted: false },
                      })
                    }
                    className={`w-full p-2.5 rounded-[6px] border text-left ${
                      video.audio.trackId === tr.id
                        ? 'bg-white border-[#FF4A12]'
                        : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.14)]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[13px] font-semibold">
                      <span>{tr.name}</span>
                      <span className="font-mono-ui text-[11px] text-[#4B4944]">{tr.bpm} BPM</span>
                    </div>
                    <div className="text-[11px] text-[#4B4944]">{tr.vibe}</div>
                  </button>
                ))}
              </div>

              {/* Custom Audio Upload */}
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
                <button
                  type="button"
                  onClick={() => audioFileRef.current?.click()}
                  className="btn-secondary w-full h-10 text-[13px] inline-flex items-center justify-center gap-2"
                >
                  <Upload size={14} />
                  {video.audio.customFileName ? `Replace (${video.audio.customFileName})` : 'Choose MP3 / WAV / M4A'}
                </button>
                {audioError && <p className="text-[12px] text-[#B91C1C]">{audioError}</p>}
                <p className="text-[11px] text-[#78746C] leading-relaxed">
                  Bundled tracks are synthesized originally in-browser with zero copyright restrictions. You are responsible for rights to any personal audio file you upload; files never leave your browser.
                </p>
              </div>

              {/* Volume Control */}
              <div className="pt-2 space-y-1">
                <label className="text-[12px] flex justify-between">
                  <span>Volume</span>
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
                    audioCtrlRef.current?.setVolume(v);
                  }}
                  className="w-full accent-[#FF4A12]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
