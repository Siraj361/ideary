import { useEffect, useRef, useState } from 'react';
import { FileText, Lightbulb, Loader, X } from 'lucide-react';
import { Post, User } from '../types/index';
import { apiService } from '../services/api';
import { Avatar } from './Avatar';
import { CategorySelect } from './CategorySelect';
import { ImagePicker } from './ImagePicker';

export interface PostDraft {
  type: 'idea' | 'article';
  title: string;
  content: string;
  categorySlug: string;
  image: File | null;          // nayi chuni hui photo
  currentImage: string | null; // edit mein pehle se lagi photo
}

interface CreatePostModalProps {
  user: User;
  postId?: string; // ho to edit, warna nayi post
  draft: PostDraft; // parent ke paas rehta hai, taake popup band hone par text na mite
  onChange: (changes: Partial<PostDraft>) => void;
  onSaved: (post: Post) => void;
  onClose: () => void;
}

const TYPES = [
  { value: 'idea',    label: 'Idea',    icon: Lightbulb, active: 'border-purple-500 bg-purple-900/30 text-white' },
  { value: 'article', label: 'Article', icon: FileText,  active: 'border-blue-500 bg-blue-900/30 text-white' },
] as const;

export const CreatePostModal: React.FC<CreatePostModalProps> = ({ user, postId, draft, onChange, onSaved, onClose }) => {
  const [isPosting, setIsPosting] = useState(false);
  const isSubmitting = useRef(false); // tez double click par do dafa na jaye
  const [error, setError] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  // Esc se band, aur popup khula ho to peeche ka page scroll na ho
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !isPosting && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, isPosting]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, []);

  const isArticle = draft.type === 'article';
  const hasImage = Boolean(draft.image || draft.currentImage);
  const heading = postId ? 'Edit post' : 'Create post';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting.current) return;
    // Kuch reh gaya ho to batao aur cursor wahin le jao
    if (isArticle && !draft.title.trim()) {
      setError('Please add a title for your article');
      titleRef.current?.focus();
      return;
    }
    if (!draft.content.trim() && !hasImage) {
      setError('Write something or add a photo');
      textRef.current?.focus();
      return;
    }
    isSubmitting.current = true;
    setIsPosting(true);
    setError('');
    try {
      const input = {
        type: draft.type,
        title: isArticle ? draft.title.trim() : undefined,
        content: draft.content.trim(),
        categorySlug: draft.categorySlug,
        image: draft.image,
        removeImage: !hasImage,
      };
      onSaved(await (postId ? apiService.updatePost(postId, input) : apiService.createPost(input)));
    } catch (err) {
      console.error('Failed to create post', err);
      setError(`Could not ${postId ? 'save' : 'post'}. Please try again.`);
      setIsPosting(false);
      isSubmitting.current = false;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4"
      // mousedown: text select karte hue mouse bahar nikal jaye to popup band na ho
      onMouseDown={(e) => e.target === e.currentTarget && !isPosting && onClose()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label={heading}
        onSubmit={handleSubmit}
        className="card w-full max-w-lg max-h-[90vh] flex flex-col"
      >
        <div className="relative p-4 border-b border-gray-800 text-center">
          <h2 className="text-lg font-bold text-white">{heading}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isPosting}
            aria-label="Close"
            className="absolute right-3 top-3 p-2 rounded-full bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="flex items-center gap-3">
            <Avatar username={user.username} avatar={user.avatar} className="w-11 h-11 text-lg" />
            <p className="flex-1 min-w-0 font-semibold text-white truncate">{user.username}</p>
            <CategorySelect value={draft.categorySlug} onChange={(categorySlug) => onChange({ categorySlug })} />
          </div>

          {isArticle && (
            <input
              ref={titleRef}
              type="text"
              autoFocus={!draft.title}
              value={draft.title}
              onChange={(e) => onChange({ title: e.target.value })}
              maxLength={255}
              placeholder="Article title (required)"
              aria-label="Article title"
              className="w-full bg-transparent border-b border-gray-800 pb-2 text-xl font-bold text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
            />
          )}

          <textarea
            ref={textRef}
            value={draft.content}
            onChange={(e) => onChange({ content: e.target.value })}
            autoFocus={!isArticle || Boolean(draft.title)}
            rows={isArticle ? 9 : 5}
            placeholder={isArticle ? 'Write your article...' : `What's on your mind, ${user.username}?`}
            aria-label="Post text"
            className="w-full resize-none bg-transparent text-lg text-gray-100 placeholder-gray-500 focus:outline-none"
          />

          <ImagePicker
            file={draft.image}
            currentImage={draft.currentImage}
            onChange={(image) => onChange({ image, currentImage: null })}
          />

          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Post type">
            {TYPES.map(({ value, label, icon: Icon, active }) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.type === value}
                onClick={() => onChange({ type: value })}
                className={`flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium ${
                  draft.type === value ? active : 'border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-gray-800">
          {error && <p role="alert" className="mb-2 text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={isPosting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {isPosting && <Loader className="w-4 h-4 animate-spin" />}
            {postId ? (isPosting ? 'Saving...' : 'Save') : isPosting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>
    </div>
  );
};
