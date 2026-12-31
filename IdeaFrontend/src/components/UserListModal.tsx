import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { User } from '../types/index';
import { Avatar } from './Avatar';
import { UserStatusDot } from './UserStatusDot';

interface UserListModalProps {
  title: string;
  loadUsers: () => Promise<User[]>;
  onClose: () => void;
}

export const UserListModal: React.FC<UserListModalProps> = ({ title, loadUsers, onClose }) => {
  const [users, setUsers] = useState<User[] | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadUsers()
      .then((list) => { if (!cancelled) setUsers(list); })
      .catch((error) => {
        console.error('User list error:', error);
        if (!cancelled) setHasError(true);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="card w-full max-w-sm max-h-[70vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="font-bold text-white">{title}</h2>
          <button onClick={onClose} aria-label="Close" autoFocus className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-2">
          {users?.map((user) => (
            <Link
              key={user.id}
              to={`/profile/${user.id}`}
              onClick={onClose}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-800"
            >
              <div className="relative">
                <Avatar username={user.username} avatar={user.avatar} />
                <UserStatusDot userId={user.id} className="absolute bottom-0 right-0 ring-2 ring-gray-900" />
              </div>
              <span className="font-medium text-white truncate">{user.username}</span>
            </Link>
          ))}
          {(hasError || !users || users.length === 0) && (
            <p className="text-center text-gray-500 text-sm py-8">
              {hasError ? 'Could not load this list' : users ? 'No one here yet' : 'Loading...'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
