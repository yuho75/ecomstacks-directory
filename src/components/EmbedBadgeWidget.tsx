'use client';

import React, { useState } from 'react';

interface EmbedBadgeWidgetProps {
  itemId: string;
  itemTitle: string;
  compact?: boolean;
}

export default function EmbedBadgeWidget({ itemId, itemTitle, compact = false }: EmbedBadgeWidgetProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [copied, setCopied] = useState(false);

  const listingUrl = `https://ecomstacksdirectory.com/items/${itemId}`;
  const badgeImageUrl = `https://ecomstacksdirectory.com/api/badge?theme=${theme}`;
  const embedHtml = `<a href="${listingUrl}" target="_blank" rel="noopener"><img src="${badgeImageUrl}" alt="Featured on EcomStacks" width="220" height="54" /></a>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(embedHtml);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy method
      const textarea = document.createElement('textarea');
      textarea.value = embedHtml;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      className={`bg-surface-container-lowest border border-outline-variant rounded-xl tool-card-shadow ${
        compact ? 'p-md' : 'p-md md:p-lg'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-emerald-600 text-[18px]">verified</span>
          <h4 className="font-headline-md text-[15px] font-bold text-on-surface">
            Official Maker Badge
          </h4>
        </div>
        <div className="inline-flex rounded-lg border border-outline-variant overflow-hidden text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`px-2 py-0.5 transition-colors cursor-pointer ${
              theme === 'light'
                ? 'bg-on-surface text-surface'
                : 'bg-surface text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`px-2 py-0.5 transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'bg-on-surface text-surface'
                : 'bg-surface text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            Dark
          </button>
        </div>
      </div>

      <p className="text-xs text-on-surface-variant leading-relaxed mb-3">
        Maker of <strong>{itemTitle}</strong>? Embed this badge in your website footer to show verified social proof.
      </p>

      {/* Live Badge Preview */}
      <div
        className={`rounded-lg border border-outline-variant/60 p-3 flex items-center justify-center mb-3 transition-colors ${
          theme === 'dark' ? 'bg-neutral-900' : 'bg-neutral-50'
        }`}
      >
        <img
          src={`/api/badge?theme=${theme}`}
          alt="Featured on EcomStacks"
          width={220}
          height={54}
          className="max-w-full h-auto"
        />
      </div>

      {/* Code Preview */}
      <pre className="text-[11px] bg-surface-container-low border border-outline-variant/50 rounded-lg p-2.5 overflow-x-auto text-on-surface-variant font-mono mb-3 whitespace-pre-wrap break-all select-all">
        {embedHtml}
      </pre>

      <button
        type="button"
        onClick={handleCopy}
        className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
          copied
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'bg-on-surface text-surface hover:opacity-90 shadow-sm'
        }`}
      >
        <span className="material-symbols-outlined text-[15px]">
          {copied ? 'check_circle' : 'content_copy'}
        </span>
        {copied ? 'Badge HTML Copied!' : 'Copy Badge HTML Code'}
      </button>
    </div>
  );
}
