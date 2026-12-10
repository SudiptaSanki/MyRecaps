import { useState } from 'react';
import { Check, Copy, Image as ImageIcon, Sparkles, Type, User, X } from 'lucide-react';
import type { AspectRatio, CardDoc } from '@/types/recap';
import { buildAiImagePrompt, type AiPromptKind } from '@/lib/templates/prompts';

interface AiPromptModalProps {
  card: CardDoc;
  ratio: AspectRatio;
  onClose: () => void;
}

export function AiPromptModal({ card, ratio, onClose }: AiPromptModalProps) {
  const [kind, setKind] = useState<AiPromptKind>('character-nobg');
  const firstDisplay = card.layers.find((l) => l.type === 'text' && l.role === 'bg-display');
  const defaultWord =
    firstDisplay && firstDisplay.type === 'text' ? firstDisplay.content.split('\n')[0] : '2026';
  const [customWord, setCustomWord] = useState(defaultWord);
  const [copied, setCopied] = useState(false);

  const result = buildAiImagePrompt(card, ratio, kind, customWord);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="AI image prompt generator"
    >
      <div className="bg-[#F1EEE7] text-[#121211] border border-[#121211] rounded-[10px] max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[rgba(18,18,17,0.14)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles size={16} strokeWidth={1.6} />
            <h2 className="text-[16px] font-semibold">{result.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prompt modal"
            className="w-8 h-8 flex items-center justify-center rounded-[6px] hover:bg-[#E6E2D9]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4">
          {/* Prompt Mode Switcher: No-BG Character / No-BG Font Graphic / Full Scene */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                ['character-nobg', 'Character / Portrait (No BG)', User],
                ['font-nobg', 'Display Font Graphic (No BG)', Type],
                ['scene-bg', 'Full Backdrop Scene', ImageIcon],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setKind(id);
                  setCopied(false);
                }}
                className={`p-2.5 rounded-[7px] border text-left flex items-center gap-2 text-[12px] font-medium transition-colors ${
                  kind === id
                    ? 'bg-[#121211] text-[#F1EEE7] border-[#121211]'
                    : 'bg-white border-[rgba(18,18,17,0.18)] text-[#121211] hover:bg-[#E6E2D9]'
                }`}
              >
                <Icon size={14} className="shrink-0" />
                <span className="leading-tight">{label}</span>
              </button>
            ))}
          </div>

          {kind === 'font-nobg' && (
            <div className="space-y-1">
              <label htmlFor="prompt-word" className="text-[12px] font-medium block">
                Text to spell in the generated font image (no background)
              </label>
              <input
                id="prompt-word"
                type="text"
                value={customWord}
                onChange={(e) => setCustomWord(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                placeholder="e.g. YOURNAME or 2026"
              />
            </div>
          )}

          <p className="text-[12.5px] text-[#4B4944] leading-relaxed">{result.usageTip}</p>

          <pre className="bg-[#141413] text-[#F1EEE7] p-4 rounded-[6px] text-[12.5px] leading-relaxed font-mono-ui whitespace-pre-wrap select-all">
            {result.prompt}
          </pre>

          <p className="text-[11px] text-[#78746C]">
            Copy this prompt into your preferred external image generator. No external AI API is called by My Recaps.
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-[rgba(18,18,17,0.14)] bg-[#E6E2D9] flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className="btn-secondary h-10 px-4 text-[13px]">
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-primary h-10 px-4 text-[13px] inline-flex items-center gap-1.5"
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied prompt' : 'Copy prompt'}
          </button>
        </div>
      </div>
    </div>
  );
}
