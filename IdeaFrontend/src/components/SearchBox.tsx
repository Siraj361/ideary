import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Search } from 'lucide-react';
import { Post, User } from '../types/index';
import { apiService } from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { Avatar } from './Avatar';

interface SearchBoxProps {
  autoFocus?: boolean;
  onClose?: () => void; // mobile par search bar band karne ke liye
}

interface Results {
  users: User[];
  posts: Post[];
}

const HEADING = 'px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-gray-500';

// Navbar ka search: likhte hi log aur posts neeche list mein aate hain
export const SearchBox: React.FC<SearchBoxProps> = ({ autoFocus, onClose }) => {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<Results | null>(null); // null = abhi dhoond rahe hain
  const [hasError, setHasError] = useState(false);
  const query = text.trim();

  useEffect(() => {
    setResults(null);
    setHasError(false);
    if (!query) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      Promise.all([apiService.searchUsers(query), apiService.searchPosts(query)])
        .then(([users, posts]) => { if (!cancelled) setResults({ users, posts }); })
        .catch((error) => {
          console.error('Search error:', error);
          if (!cancelled) setHasError(true);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const close = () => {
    setText('');
    setIsOpen(false);
    onClose?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Enter = pehla result
    const [user] = results?.users ?? [];
    const [post] = results?.posts ?? [];
    if (!user && !post) return;
    navigate(user ? `/profile/${user.id}` : `/post/${post.id}`);
    close();
  };

  return (
    <div ref={ref} className="relative w-full">
      <form onSubmit={handleSubmit} role="search">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={text}
          autoFocus={autoFocus}
          placeholder="Search Ideary"
          aria-label="Search people and posts"
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => e.key === 'Escape' && close()}
          className="w-full h-10 rounded-full bg-gray-800 pl-9 pr-4 text-sm text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </form>

      {isOpen && query && (
        <div className="absolute left-0 right-0 top-full mt-2 max-h-96 overflow-y-auto rounded-xl border border-gray-800 bg-gray-900 p-2 shadow-2xl">
          {Boolean(results?.users.length) && <p className={HEADING}>People</p>}
          {results?.users.map((user) => (
            <Link
              key={user.id}
              to={`/profile/${user.id}`}
              onClick={close}
              className="flex items-center gap-3 rounded-lg p-2 hover:bg-gray-800"
            >
              <Avatar username={user.username} avatar={user.avatar} className="w-9 h-9" />
              <span className="truncate text-sm font-medium text-white">{user.username}</span>
            </Link>
          ))}
          {Boolean(results?.posts.length) && <p className={HEADING}>Posts</p>}
          {results?.posts.map((post) => (
            <Link
              key={post.id}
              to={`/post/${post.id}`}
              onClick={close}
              className="flex items-center gap-3 rounded-lg p-2 hover:bg-gray-800"
            >
              {post.image ? (
                <img src={getImageUrl(post.image)} alt="" className="h-9 w-9 flex-shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-gray-800">
                  <FileText className="h-4 w-4 text-gray-400" />
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-white">{post.title || post.content}</span>
                <span className="block truncate text-xs text-gray-500">{post.author.username} · {post.views ?? 0} views</span>
              </span>
            </Link>
          ))}
          {!results?.users.length && !results?.posts.length && (
            <p className="py-4 text-center text-sm text-gray-500">
              {hasError ? 'Search failed' : results ? 'Nothing found' : 'Searching...'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
