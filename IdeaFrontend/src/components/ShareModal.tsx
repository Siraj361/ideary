import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Link2, MoreHorizontal, Send, X } from 'lucide-react';
import { Post } from '../types/index';
import { apiService } from '../services/api';
import { publishPostChange } from '../hooks/usePostUpdates';
import { getImageUrl, getShareUrl } from '../utils/imageUrl';

interface ShareModalProps {
  post: Post;
  isLoggedIn: boolean;
  onClose: () => void;
}

const LOGOS = {
  whatsapp: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z',
  facebook: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  x: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z',
};

const Logo: React.FC<{ path: string }> = ({ path }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6" aria-hidden="true"><path d={path} /></svg>
);

const ITEM = 'group flex w-full flex-col items-center gap-2 text-xs text-gray-300';
const CIRCLE = 'flex h-14 w-14 items-center justify-center rounded-full text-white transition-transform group-hover:scale-105';

const shorten = (text: string, max: number) => {
  const chars = [...text.replace(/\s+/g, ' ').trim()];
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : chars.join('');
};

export const ShareModal: React.FC<ShareModalProps> = ({ post, isLoggedIn, onClose }) => {
  const [isCopied, setIsCopied] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);
  const isCounted = useRef(false);

  const url = getShareUrl(post.id);
  const text = shorten(post.title || post.content || '', 120) || `Post by ${post.author.username} on Ideary`;
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);

  const apps = [
    { name: 'WhatsApp', color: 'bg-[#25D366]', icon: <Logo path={LOGOS.whatsapp} />, href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}` },
    { name: 'Facebook', color: 'bg-[#0866FF]', icon: <Logo path={LOGOS.facebook} />, href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { name: 'X', color: 'bg-black ring-1 ring-gray-700', icon: <Logo path={LOGOS.x} />, href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}` },
    { name: 'Telegram', color: 'bg-[#229ED9]', icon: <Send className="h-6 w-6" />, href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}` },
  ];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [isCopied]);

  // Popup ek dafa khula = zyada se zyada ek share gino
  const countShare = () => {
    if (!isLoggedIn || isCounted.current) return;
    isCounted.current = true;
    apiService.sharePost(post.id)
      .then((shares) => publishPostChange(post.id, { shares }))
      .catch((error) => console.error('Share count error:', error));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // http wali site par clipboard band hota hai, purana tareeqa
      linkRef.current?.select();
      if (!document.execCommand('copy')) return; // link select ho chuka hai, user khud copy kar le
    }
    setIsCopied(true);
    countShare();
  };

  const handleMore = async () => {
    try {
      await navigator.share({ title: text, url });
      countShare();
      onClose();
    } catch (error) {
      if ((error as Error).name !== 'AbortError') console.error('Share failed:', error);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share post"
        className="w-full max-w-md rounded-t-2xl border border-gray-800 bg-gray-900 pb-[env(safe-area-inset-bottom)] sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-800 p-4">
          <h2 className="font-bold text-white">Share post</h2>
          <button onClick={onClose} aria-label="Close" autoFocus className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-gray-800/60 p-3">
            {post.image && <img src={getImageUrl(post.image)} alt="" className="h-12 w-12 flex-shrink-0 rounded-lg object-cover" />}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{text}</p>
              <p className="truncate text-xs text-gray-500">by {post.author.username}</p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-y-4">
            {apps.map((app) => (
              <a key={app.name} href={app.href} target="_blank" rel="noopener noreferrer" onClick={countShare} className={ITEM}>
                <span className={`${CIRCLE} ${app.color}`}>{app.icon}</span>
                {app.name}
              </a>
            ))}
            {typeof navigator.share === 'function' && (
              <button onClick={handleMore} className={ITEM}>
                <span className={`${CIRCLE} bg-gray-700`}><MoreHorizontal className="h-6 w-6" /></span>
                More
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-gray-700 bg-gray-950 p-1.5 pl-3">
            <Link2 className="h-4 w-4 flex-shrink-0 text-gray-500" />
            <input
              ref={linkRef}
              readOnly
              value={url}
              aria-label="Post link"
              onFocus={(e) => e.target.select()}
              className="min-w-0 flex-1 bg-transparent text-sm text-gray-300 outline-none"
            />
            <button
              onClick={handleCopy}
              className={`flex flex-shrink-0 items-center gap-1 rounded-lg px-4 py-2 text-sm font-semibold text-white ${isCopied ? 'bg-green-600' : 'bg-blue-600 hover:bg-blue-500'}`}
            >
              {isCopied && <Check className="h-4 w-4" />}
              <span aria-live="polite">{isCopied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
