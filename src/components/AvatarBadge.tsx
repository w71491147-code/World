import React, { useEffect, useState } from 'react';
import { AVATAR_PRESETS } from '../data/seedData';

interface AvatarBadgeProps {
  avatarId: string;
  username: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarBadgeProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-lg',
  xl: 'h-24 w-24 text-2xl',
};

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarId,
  username,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarId]);
  const isCustomImage = avatarId.startsWith('data:image/') || avatarId.startsWith('http');
  const preset = AVATAR_PRESETS.find((p) => p.id === avatarId) ?? AVATAR_PRESETS[0];

  const fallbackInitials = username
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || preset.initials;

  if (isCustomImage && !imgError) {
    return (
      <img
        src={avatarId}
        alt={username}
        onError={() => setImgError(true)}
        referrerPolicy="no-referrer"
        className={`rounded-full object-cover ring-2 ring-violet-500/50 shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={username}
      className={`rounded-full bg-gradient-to-br ${preset.gradient} ring-2 ring-violet-400/40 flex items-center justify-center font-semibold tracking-wide text-white shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {fallbackInitials}
    </div>
  );
};
