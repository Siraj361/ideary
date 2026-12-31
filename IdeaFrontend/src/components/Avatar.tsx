import { useState } from 'react';
import { getImageUrl } from '../utils/imageUrl';

interface AvatarProps {
  username?: string;
  avatar?: string | null;
  className?: string; // size, aur initial ke liye text size
}

// Photo na ho ya load na ho to naam ka pehla harf dikhata hai
export const Avatar: React.FC<AvatarProps> = ({ username, avatar, className = 'w-10 h-10' }) => {
  const url = getImageUrl(avatar);
  const [failedUrl, setFailedUrl] = useState('');

  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt={username || ''}
        onError={() => setFailedUrl(url)}
        className={`rounded-full object-cover flex-shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`rounded-full flex-shrink-0 bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center font-bold text-white ${className}`}
    >
      {username?.charAt(0).toUpperCase() || '?'}
    </div>
  );
};
