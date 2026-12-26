import React from 'react';

export type DeoLogoVariant = 'auto' | 'light' | 'dark' | 'emblem';

interface Props {
  size?: number;
  className?: string;
  showText?: boolean;
  asImg?: boolean;
  alt?: string;
  variant?: DeoLogoVariant;
}

const resolveLogoSrc = (variant: DeoLogoVariant, size: number): string => {
  if (variant === 'dark') return '/branding/deo-chhath-seva-logo-dark.png';
  if (variant === 'light') return '/branding/deo-chhath-seva-logo-transparent.png';
  if (variant === 'emblem') return '/branding/deo-chhath-seva-emblem.png';
  return size <= 80
    ? '/branding/deo-chhath-seva-emblem.png'
    : '/branding/deo-chhath-seva-logo-transparent.png';
};

export const DeoChhathSevaLogo: React.FC<Props> = ({
  size = 48,
  className = '',
  alt = 'DEO CHHATH SEVA - NEXTGEN DEVBHOOMI FOUNDATION',
  variant = 'auto',
}) => (
  <img
    src={resolveLogoSrc(variant, size)}
    alt={alt}
    width={size}
    height={size}
    decoding="async"
    fetchPriority={size > 80 ? 'high' : 'auto'}
    className={`shrink-0 drop-shadow-sm select-none object-contain ${className}`}
  />
);

export const NextGenFoundationLogo = DeoChhathSevaLogo;
