import React from 'react';
import { useIsOnline } from '../services/socket';

interface UserStatusDotProps {
  userId?: string;
  isOnline?: boolean; // socket connected na ho to ye use hota hai
  className?: string;
}

export const UserStatusDot: React.FC<UserStatusDotProps> = ({
  userId,
  isOnline = false,
  className = '',
}) => {
  const online = useIsOnline(userId, isOnline);

  return (
    <span
      className={`inline-flex items-center justify-center w-3 h-3 rounded-full ${
        online ? 'bg-green-400' : 'bg-gray-500'
      } ${className}`}
      title={online ? 'Online' : 'Offline'}
    />
  );
};
