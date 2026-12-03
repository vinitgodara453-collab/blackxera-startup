import React from 'react';

export type AppBrandId =
  | 'telegram'
  | 'instagram'
  | 'whatsapp'
  | 'youtube'
  | 'facebook'
  | 'x'
  | 'discord'
  | 'gmail';

interface RealAppIconProps {
  brand: AppBrandId;
  className?: string;
}

export const RealAppIcon: React.FC<RealAppIconProps> = ({
  brand,
  className = 'w-7 h-7',
}) => {
  switch (brand) {
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#26A5E4" />
          <path
            fill="#FFFFFF"
            d="M17.46 7.28a.65.65 0 0 0-.69-.08L5.98 11.42a.52.52 0 0 0 .04.98l2.75.87 6.38-4.01c.29-.18.56-.08.34.12l-5.17 4.66-.19 2.91c.28 0 .41-.13.57-.28l1.36-1.31 2.83 2.09c.52.29.9.14 1.03-.49l1.86-8.77a.64.64 0 0 0-.32-.91Z"
          />
        </svg>
      );

    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ig_grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FD5949" />
              <stop offset="45%" stopColor="#D6249F" />
              <stop offset="100%" stopColor="#285AEB" />
            </linearGradient>
          </defs>
          <rect width="24" height="24" rx="6.5" fill="url(#ig_grad)" />
          <rect
            x="5.2"
            y="5.2"
            width="13.6"
            height="13.6"
            rx="4"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.7"
          />
          <circle
            cx="12"
            cy="12"
            r="3.2"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.7"
          />
          <circle cx="16.1" cy="7.9" r="1" fill="#FFFFFF" />
        </svg>
      );

    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#25D366" />
          <path
            fill="#FFFFFF"
            d="M12.04 5.7a6.27 6.27 0 0 0-5.38 9.48L5.8 18.3l3.2-.84a6.27 6.27 0 1 0 3.04-11.76Zm3.67 8.95c-.16.44-.91.84-1.26.89-.34.05-.77.07-1.24-.08a11.4 11.4 0 0 1-1.12-.41c-1.97-.85-3.25-2.85-3.35-2.98-.1-.13-.8-1.06-.8-2.02 0-.96.5-1.43.68-1.63.18-.2.4-.25.53-.25h.38c.12 0 .28-.04.44.33.16.38.54 1.32.59 1.42.05.1.08.22.02.35-.07.13-.1.21-.2.32-.1.12-.21.26-.3.35-.1.1-.2.2-.09.4.12.2.52.86 1.12 1.39.77.69 1.42.9 1.62 1 .2.1.32.08.43-.05.12-.13.5-.58.64-.78.13-.2.27-.16.45-.1.18.07 1.15.54 1.35.64.2.1.33.15.38.23.05.08.05.47-.1.91Z"
          />
        </svg>
      );

    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="1.5" y="4.5" width="21" height="15" rx="4.5" fill="#FF0000" />
          <path fill="#FFFFFF" d="M10 9.1 15.6 12 10 14.9V9.1Z" />
        </svg>
      );

    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="12" fill="#1877F2" />
          <path
            fill="#FFFFFF"
            d="M15.1 12.8l.45-2.9h-2.8V8c0-.8.39-1.57 1.64-1.57h1.27V3.97s-1.15-.2-2.25-.2c-2.3 0-3.8 1.39-3.8 3.91v2.22H7.05v2.9h2.56V20h3.14v-7.2h2.35Z"
          />
        </svg>
      );

    case 'x':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#18181B" />
          <path
            fill="#FFFFFF"
            d="M16.95 5.5h2.32l-5.07 5.8 5.96 7.88h-4.67l-3.66-4.78-4.18 4.78H5.33l5.42-6.2L5.04 5.5h4.79l3.3 4.37 3.82-4.37Zm-.81 12.29h1.29L9.1 6.81H7.72l8.42 10.98Z"
          />
        </svg>
      );

    case 'discord':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6.5" fill="#5865F2" />
          <path
            fill="#FFFFFF"
            d="M17.2 7.55a12.3 12.3 0 0 0-3.04-.94c-.13.23-.28.55-.39.8a11.3 11.3 0 0 0-3.54 0c-.11-.25-.26-.57-.4-.8a12.2 12.2 0 0 0-3.03.94C4.9 10.42 4.38 13.22 4.64 15.98a12.4 12.4 0 0 0 3.72 1.88c.3-.41.57-.85.8-1.31a8 8 0 0 1-1.26-.6c.1-.08.21-.16.31-.24a8.8 8.8 0 0 0 7.58 0c.1.08.2.16.31.24-.4.24-.82.44-1.26.6.23.46.5.9.8 1.31a12.4 12.4 0 0 0 3.72-1.88c.31-3.2-.53-5.97-2.16-8.43ZM9.68 14.3c-.73 0-1.33-.67-1.33-1.49s.59-1.49 1.33-1.49c.74 0 1.34.67 1.33 1.49 0 .82-.59 1.49-1.33 1.49Zm4.64 0c-.73 0-1.33-.67-1.33-1.49s.59-1.49 1.33-1.49c.74 0 1.34.67 1.33 1.49 0 .82-.59 1.49-1.33 1.49Z"
          />
        </svg>
      );

    case 'gmail':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#FFFFFF" />
          <path
            fill="#4285F4"
            d="M20.2 12.2c0-.6-.05-1.18-.15-1.74H12v3.3h4.6a3.94 3.94 0 0 1-1.7 2.58v2.14h2.75c1.61-1.48 2.55-3.67 2.55-6.28Z"
          />
          <path
            fill="#34A853"
            d="M12 20.5c2.3 0 4.24-.76 5.65-2.06l-2.75-2.14c-.76.51-1.74.82-2.9.82-2.23 0-4.12-1.5-4.8-3.53H4.36v2.21A8.5 8.5 0 0 0 12 20.5Z"
          />
          <path
            fill="#FBBC05"
            d="M7.2 13.59a5.1 5.1 0 0 1 0-3.18V8.2H4.36a8.5 8.5 0 0 0 0 7.6l2.84-2.21Z"
          />
          <path
            fill="#EA4335"
            d="M12 6.88c1.25 0 2.38.43 3.26 1.28l2.45-2.45C16.23 4.33 14.3 3.5 12 3.5a8.5 8.5 0 0 0-7.64 4.7L7.2 10.41c.68-2.03 2.57-3.53 4.8-3.53Z"
          />
        </svg>
      );
  }
};
