import React from 'react';
import { PlayerProfile } from '../types/game';
import { FRAME_STYLES, PRESET_AVATARS } from '../utils/storage';
import { BadgeSvg, PresetAvatarSvg } from './CustomIcons';

interface PlayerAvatarBadgeProps {
  profile: PlayerProfile;
  size?: number;
  showBadge?: boolean;
  className?: string;
}

export const PlayerAvatarBadge: React.FC<PlayerAvatarBadgeProps> = ({
  profile,
  size = 56,
  showBadge = true,
  className = '',
}) => {
  const frame = FRAME_STYLES[profile.frameStyle] || FRAME_STYLES.gold;
  const preset =
    PRESET_AVATARS.find((a) => a.id === profile.avatarId) || PRESET_AVATARS[0];

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className={`w-full h-full rounded-full overflow-hidden border-[3px] shadow-lg flex items-center justify-center ${frame.border} ${frame.glow}`}
        style={{
          backgroundColor: profile.customAvatarDataUrl ? '#fff8ee' : preset.bg,
        }}
      >
        {profile.customAvatarDataUrl ? (
          <img
            src={profile.customAvatarDataUrl}
            alt={profile.nickname}
            className="w-full h-full object-cover"
          />
        ) : (
          <PresetAvatarSvg id={preset.id} size={Math.round(size * 0.72)} />
        )}
      </div>

      {showBadge && profile.badgeEmoji && (
        <span
          className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#fffaf2] border border-[#d9a87e] flex items-center justify-center shadow"
          aria-hidden="true"
        >
          <BadgeSvg id={profile.badgeEmoji} size={14} />
        </span>
      )}
    </div>
  );
};
