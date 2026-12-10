import { useState } from 'react';
import { Archive, CheckCircle2, Download, Film, Image as ImageIcon, Loader2, Share2, X } from 'lucide-react';
import { RATIO_DIMENSIONS, type AspectRatio, type CardDoc } from '@/types/recap';
import {
  buildCardFilename,
  buildZipFilename,
  exportAllCardsToZip,
  exportCardToPngBlob,
  openLinkedInShareIntent,
  openXShareIntent,
  triggerBlobDownload,
  tryNativeShareFile,
} from '@/lib/export/exporter';

interface ExportShareModalProps {
  cards: CardDoc[];
  activeCard: CardDoc;
  ratio: AspectRatio;
  username: string;
  onSwitchToVideo: () => void;
  onClose: () => void;
}

export function ExportShareModal({
  cards,
  activeCard,
  ratio,
  username,
  onSwitchToVideo,
  onClose,
}: ExportShareModalProps) {
  const [highRes, setHighRes] = useState(false);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const dims = RATIO_DIMENSIONS[ratio];
  const activeIdx = Math.max(0, cards.findIndex((c) => c.id === activeCard.id));

  const handleDownloadActivePng = async () => {
    setBusyMsg('Rendering high-quality PNG…');
    setErrMsg(null);
    setDoneMsg(null);
    try {
      const blob = await exportCardToPngBlob(activeCard, ratio, highRes);
      const filename = buildCardFilename(username, activeIdx, activeCard.templateId, ratio);
      triggerBlobDownload(blob, filename);
      setDoneMsg(`Downloaded ${filename}`);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'PNG export failed.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleDownloadAllZip = async () => {
    setBusyMsg(`Exporting ${cards.length} cards to ZIP…`);
    setErrMsg(null);
    setDoneMsg(null);
    try {
      const zipBlob = await exportAllCardsToZip(cards, ratio, username, highRes, (cur, total) => {
        setBusyMsg(`Rendering card ${cur} of ${total}…`);
      });
      const filename = buildZipFilename(username, ratio);
      triggerBlobDownload(zipBlob, filename);
      setDoneMsg(`Downloaded ${filename}`);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'ZIP export failed.');
    } finally {
      setBusyMsg(null);
    }
  };

  const handleShareActive = async (dest: 'native' | 'linkedin' | 'x') => {
    setErrMsg(null);
    setBusyMsg('Preparing card to share…');
    try {
      const blob = await exportCardToPngBlob(activeCard, ratio, highRes);
      const filename = buildCardFilename(username, activeIdx, activeCard.templateId, ratio);

      if (dest === 'native') {
        const shared = await tryNativeShareFile(
          blob,
          filename,
          `My 2026 Developer Recap (@${username})`,
          'My 2026 GitHub recap card made with My Recaps.'
        );
        if (!shared) {
          triggerBlobDownload(blob, filename);
          setDoneMsg(`Native share unavailable on this browser — downloaded ${filename} instead.`);
        }
      } else if (dest === 'x') {
        triggerBlobDownload(blob, filename);
        openXShareIntent(username);
        setDoneMsg(`Downloaded ${filename}. Attach it directly in the X composer tab.`);
      } else {
        triggerBlobDownload(blob, filename);
        openLinkedInShareIntent();
        setDoneMsg(`Downloaded ${filename}. Attach it directly in the LinkedIn post tab.`);
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Share failed.');
    } finally {
      setBusyMsg(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Export and share recap"
    >
      <div className="bg-[#F1EEE7] text-[#121211] border border-[#121211] rounded-[10px] max-w-lg w-full overflow-hidden">
        <div className="px-5 py-4 border-b border-[rgba(18,18,17,0.14)] flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-semibold">Export &amp; share</h2>
            <p className="text-[12px] font-mono-ui text-[#4B4944]">
              {dims.label} ({highRes ? `${dims.width * 2}×${dims.height * 2}` : `${dims.width}×${dims.height}`}) · @{username}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="w-8 h-8 flex items-center justify-center rounded-[6px] hover:bg-[#E6E2D9]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Resolution toggle */}
          <label className="flex items-center justify-between bg-[#E6E2D9] px-3.5 py-2.5 rounded-[6px] cursor-pointer">
            <div>
              <div className="text-[13px] font-medium">Ultra-sharp 2× PNG resolution</div>
              <div className="text-[11px] text-[#4B4944]">
                Doubles PNG pixel dimensions for crisp retina social feeds.
              </div>
            </div>
            <input
              type="checkbox"
              checked={highRes}
              onChange={(e) => setHighRes(e.target.checked)}
              className="w-4 h-4 accent-[#FF4A12]"
            />
          </label>

          {/* Primary export buttons */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busyMsg !== null}
              onClick={handleDownloadActivePng}
              className="btn-primary w-full h-11 px-4 text-[14px] inline-flex items-center justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <ImageIcon size={16} />
                Download current card (PNG)
              </span>
              <Download size={15} />
            </button>

            <button
              type="button"
              disabled={busyMsg !== null}
              onClick={handleDownloadAllZip}
              className="btn-secondary w-full h-11 px-4 text-[14px] inline-flex items-center justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <Archive size={16} />
                Download all {cards.length} cards (ZIP)
              </span>
              <Download size={15} />
            </button>

            <button
              type="button"
              disabled={busyMsg !== null}
              onClick={() => {
                onClose();
                onSwitchToVideo();
              }}
              className="w-full h-11 px-4 rounded-[6px] bg-[#141413] text-[#F1EEE7] hover:bg-[#242422] text-[14px] font-medium inline-flex items-center justify-between transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Film size={16} />
                Create &amp; export animated video (MP4 / WebM)
              </span>
              <span className="font-mono-ui text-[11px] text-[#D6FF38]">30 FPS</span>
            </button>
          </div>

          {/* Direct Sharing */}
          <div className="pt-3 border-t border-[rgba(18,18,17,0.14)] space-y-2.5">
            <div className="text-[13px] font-semibold">Share current card</div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={busyMsg !== null}
                onClick={() => handleShareActive('linkedin')}
                className="btn-secondary h-10 text-[13px]"
              >
                LinkedIn
              </button>
              <button
                type="button"
                disabled={busyMsg !== null}
                onClick={() => handleShareActive('x')}
                className="btn-secondary h-10 text-[13px]"
              >
                Post on X
              </button>
              <button
                type="button"
                disabled={busyMsg !== null}
                onClick={() => handleShareActive('native')}
                className="btn-secondary h-10 text-[13px] inline-flex items-center justify-center gap-1.5"
              >
                <Share2 size={13} />
                Share
              </button>
            </div>
            <p className="text-[11px] text-[#78746C]">
              Because LinkedIn and X require manual media attachment in browser post flows, clicking either downloads your PNG and opens the post composer.
            </p>
          </div>

          {busyMsg && (
            <div className="flex items-center gap-2 text-[13px] font-mono-ui bg-[#141413] text-[#F1EEE7] px-3.5 py-2.5 rounded-[6px]">
              <Loader2 size={14} className="animate-spin text-[#D6FF38]" />
              <span>{busyMsg}</span>
            </div>
          )}

          {doneMsg && (
            <div className="flex items-start gap-2 text-[12px] bg-[#ECFDF5] border border-[#15803D] text-[#14532D] px-3.5 py-2.5 rounded-[6px]">
              <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
              <span>{doneMsg}</span>
            </div>
          )}

          {errMsg && (
            <div className="text-[12px] bg-[#FFF4F2] border border-[#D2122E] text-[#8E0B1D] px-3.5 py-2.5 rounded-[6px]">
              {errMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
