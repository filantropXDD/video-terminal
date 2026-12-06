import React from 'react';

const TelegramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M21.94 4.66a1.5 1.5 0 0 0-1.66-.27L3.1 11.46a1.4 1.4 0 0 0 .1 2.62l4.23 1.43 1.63 5.09a1.2 1.2 0 0 0 2.02.47l2.48-2.46 4.46 3.28a1.45 1.45 0 0 0 2.27-.87l2.9-14.72a1.5 1.5 0 0 0-.25-1.64ZM9.78 14.94l-.65 3.45-1.15-3.6 9.93-6.64-8.13 6.79Z" />
  </svg>
);

const GeminiSparkIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 2c.4 4.9 4.1 8.6 9 9-4.9.4-8.6 4.1-9 9-.4-4.9-4.1-8.6-9-9 4.9-.4 8.6-4.1 9-9Z" />
  </svg>
);

export const CreditsBlock: React.FC = () => {
  return (
    <div
      className="pt-3 mt-1 border-t flex flex-col items-center gap-2"
      style={{ borderColor: 'var(--vt-border)' }}
    >
      <a
        href="https://t.me/rvxvw"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-xs font-semibold transition-opacity hover:opacity-80"
        style={{ color: 'var(--vt-accent)' }}
      >
        <TelegramIcon className="w-4 h-4 shrink-0" />
        <span>rvxvw</span>
      </a>

      <div
        className="inline-flex items-center gap-1.5 text-xs"
        style={{ color: 'var(--vt-text-muted)' }}
      >
        <GeminiSparkIcon className="w-3.5 h-3.5 shrink-0" />
        <span>Gemini 4 Hydrogen</span>
      </div>
    </div>
  );
};
