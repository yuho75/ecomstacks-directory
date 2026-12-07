'use client';

interface VisitWebsiteButtonProps {
  itemId: string;
  url: string;
  compact?: boolean;
  label?: string;
}

export default function VisitWebsiteButton({
  itemId,
  url,
  compact = false,
  label,
}: VisitWebsiteButtonProps) {
  const handleClick = () => {
    fetch('/api/track-click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, type: 'website_click' }),
    }).catch(() => {});
  };

  if (compact) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className="inline-flex items-center gap-1 bg-primary text-on-primary px-2.5 py-1 rounded-md font-semibold text-xs hover:brightness-110 active:scale-95 transition-all whitespace-nowrap shadow-sm"
      >
        {label || 'Visit'}
        <span className="material-symbols-outlined text-[13px]">north_east</span>
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className="bg-primary text-on-primary px-md py-sm rounded-lg font-semibold text-[15px] flex items-center justify-center gap-xs hover:brightness-110 active:scale-95 transition-all w-full sm:w-auto text-center whitespace-nowrap shadow-sm"
    >
      {label || 'Visit Website'}{' '}
      <span className="material-symbols-outlined text-[18px]">north_east</span>
    </a>
  );
}
