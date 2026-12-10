import { useState } from 'react';
import { Check, Copy, Sparkles, X } from 'lucide-react';
import type { AspectRatio, CardDoc } from '@/types/recap';
import { buildAiImagePrompt } from '@/lib/templates/prompts';

interface AiPromptModalProps {
  card: CardDoc;
  ratio: AspectRatio;
  onClose: () => void;
}

export function AiPromptModal({ card, ratio, onClose }: AiPromptModalProps) {
  const promptText = buildAiImagePrompt(card, ratio);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback selection
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="AI image prompt generator"
    >
      <div className="bg-[#F1EEE7] text-[#121211] border border-[#121211] rounded-[10px] max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[rgba(18,18,17,0.14)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles size={16} strokeWidth={1.6} />
            <h2 className="text-[16px] font-semibold">AI image prompt for {card.title}</h2>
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
          <p className="text-[13px] text-[#4B4944]">
            Copy this prompt into your preferred external image generator, then upload the generated artwork as a Background Image or Transparent PNG layer in the Media tab. No external AI API is called from My Recaps.
          </p>

          <pre className="bg-[#141413] text-[#F1EEE7] p-4 rounded-[6px] text-[12.5px] leading-relaxed font-mono-ui whitespace-pre-wrap select-all">
            {promptText}
          </pre>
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
