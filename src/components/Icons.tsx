import React from 'react';

export const ArrowRightIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`ico ${className}`}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M2 8h11M9 4l4 4-4 4"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    />
  </svg>
);

export const ArrowDownIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`ico ${className}`}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M8 2v11M4 9l4 4 4-4"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    />
  </svg>
);

export const PixelFaceIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`pixel-face-ico ${className}`}
    viewBox="0 0 8 8"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {/* Square outline */}
    <rect x="0" y="0" width="8" height="1" />
    <rect x="0" y="7" width="8" height="1" />
    <rect x="0" y="1" width="1" height="6" />
    <rect x="7" y="1" width="1" height="6" />
    {/* Two eye pixels */}
    <rect x="2" y="2" width="1" height="1" />
    <rect x="5" y="2" width="1" height="1" />
    {/* Mouth bar */}
    <rect x="2" y="5" width="4" height="1" />
  </svg>
);

export const XLogoIcon: React.FC = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const VideoPlayIcon: React.FC = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
    <path d="M10 9l5.5 3-5.5 3V9z" fill="currentColor" stroke="none" />
  </svg>
);

export const ChatBubbleIcon: React.FC = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 11.5c0 4.142-3.582 7.5-8 7.5a8.4 8.4 0 0 1-3.36-.69L4 20l1.38-3.62A7.16 7.16 0 0 1 4 11.5C4 7.358 7.582 4 12 4s8 3.358 8 7.5z" />
  </svg>
);
