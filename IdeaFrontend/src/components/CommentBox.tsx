import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerDownRight, Send, ThumbsUp } from 'lucide-react';
import { Comment, AuthState } from '../types/index';
import { UserStatusDot } from './UserStatusDot';
import { formatRelativeTime } from '../utils/time';
import { ActionMenu } from './ActionMenu';
import { Avatar } from './Avatar';
import { ConfirmDelete } from './ConfirmDelete';

interface CommentBoxProps {
  comments: Comment[];
  auth: AuthState;
  onAddComment: (content: string, parentId?: string) => Promise<unknown>;
  onEditComment: (commentId: string, content: string) => Promise<unknown>;
  onDeleteComment: (commentId: string) => Promise<unknown>;
  onLikeComment: (commentId: string) => void;
  onLoginRequired: () => void;
  canDeleteAll?: boolean; // post ka malik kisi ka bhi comment hata sakta hai
  isLoading?: boolean;
  hasError?: boolean;
  highlightId?: string | null; // notification se aane par ye comment dikhao
}

// ─── Likhne ka box (comment aur reply dono) ───────────────
interface CommentFormProps {
  auth: AuthState;
  placeholder: string;
  initialText?: string;
  autoFocus?: boolean;
  small?: boolean;
  onSubmit: (content: string) => Promise<unknown>;
  onCancel?: () => void;
}

const CommentForm: React.FC<CommentFormProps> = ({
  auth, placeholder, initialText = '', autoFocus, small, onSubmit, onCancel,
}) => {
  const [text, setText] = useState(initialText);
  const [isSending, setIsSending] = useState(false);
  const isSubmitting = useRef(false); // tez double click par do dafa na jaye
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isSubmitting.current) return;
    isSubmitting.current = true;
    setIsSending(true);
    setError('');
    try {
      await onSubmit(text.trim());
      setText('');
    } catch (err) {
      console.error('Error adding comment:', err);
      setError('Could not post. Please try again.'); // text wahin rehta hai
    } finally {
      setIsSending(false);
      isSubmitting.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 sm:gap-3">
      <Avatar
        username={auth.user?.username}
        avatar={auth.user?.avatar}
        className={small ? 'w-7 h-7 text-xs' : 'w-10 h-10'}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1 rounded-2xl bg-gray-800 border border-gray-700 focus-within:border-blue-500 pr-1">
          <input
            type="text"
            value={text}
            autoFocus={autoFocus}
            maxLength={2000}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
            className="flex-1 min-w-0 bg-transparent px-4 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim() || isSending}
            aria-label="Send"
            className="p-2 rounded-full text-blue-400 hover:bg-gray-700 disabled:text-gray-600 disabled:hover:bg-transparent"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      </div>
    </form>
  );
};

// ─── Ek comment ya reply ──────────────────────────────────
interface CommentItemProps {
  comment: Comment;
  isReply?: boolean;
  isHighlighted: boolean;
  auth: AuthState;
  canDelete?: boolean;
  replyCount?: number;
  onEdit: CommentBoxProps['onEditComment'];
  onDelete: CommentBoxProps['onDeleteComment'];
  onLike: () => void;
  onReply: () => void;
}

const CommentItem: React.FC<CommentItemProps> = ({
  comment, isReply, isHighlighted, auth, canDelete, replyCount = 0, onEdit, onDelete, onLike, onReply,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isMine = Boolean(auth.user) && String(auth.user?.id) === String(comment.author.id);

  useEffect(() => {
    if (isHighlighted) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isHighlighted]);

  if (isEditing) {
    return (
      <div>
        <CommentForm
          auth={auth}
          small={isReply}
          autoFocus
          placeholder="Edit your comment..."
          initialText={comment.content}
          onSubmit={async (content) => {
            await onEdit(comment.id, content);
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
        />
        <button onClick={() => setIsEditing(false)} className="mt-1 ml-14 text-xs text-gray-500 hover:text-white">
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div ref={ref} className="flex gap-2 sm:gap-3">
      {isDeleting && (
        <ConfirmDelete
          title="Delete comment?"
          message={replyCount > 0 ? 'Its replies will be removed too. This cannot be undone.' : 'This cannot be undone.'}
          onConfirm={() => onDelete(comment.id)}
          onClose={() => setIsDeleting(false)}
        />
      )}
      <div className="relative self-start">
        <Avatar
          username={comment.author.username}
          avatar={comment.author.avatar}
          className={isReply ? 'w-7 h-7 text-xs' : 'w-10 h-10'}
        />
        <UserStatusDot
          userId={comment.author.id}
          isOnline={comment.author.isOnline}
          className={`absolute bottom-0 right-0 ring-2 ring-gray-900 ${isReply ? '!w-2 !h-2' : ''}`}
        />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1">
        <div className={`min-w-0 rounded-2xl bg-gray-800 px-4 py-2 ${isHighlighted ? 'ring-2 ring-blue-500' : ''}`}>
          <Link to={`/profile/${comment.author.id}`} className="text-sm font-semibold text-white hover:text-blue-400">
            {comment.author.username}
          </Link>
          <p className="text-sm text-gray-200 whitespace-pre-line break-words">{comment.content}</p>
        </div>
        {(isMine || canDelete) && (
          <ActionMenu
            label="Comment options"
            onEdit={isMine ? () => setIsEditing(true) : undefined}
            onDelete={() => setIsDeleting(true)}
          />
        )}
        </div>
        <div className="mt-1 ml-3 flex items-center gap-4 text-xs text-gray-500">
          <span>{formatRelativeTime(comment.createdAt)}</span>
          <button
            onClick={onLike}
            aria-pressed={Boolean(comment.isLiked)}
            className={`font-semibold ${comment.isLiked ? 'text-blue-400' : 'hover:text-white'}`}
          >
            {comment.isLiked ? 'Liked' : 'Like'}
          </button>
          <button onClick={onReply} className="font-semibold hover:text-white">Reply</button>
          {comment.likes > 0 && (
            <span className="flex items-center gap-1" title={`${comment.likes} likes`}>
              <ThumbsUp className="w-3 h-3 fill-blue-500 text-blue-500" />
              {comment.likes}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Comment aur us ki replies ────────────────────────────
interface CommentThreadProps {
  comment: Comment;
  replies: Comment[];
  auth: AuthState;
  highlightId?: string | null;
  onAddComment: CommentBoxProps['onAddComment'];
  onEditComment: CommentBoxProps['onEditComment'];
  onDeleteComment: CommentBoxProps['onDeleteComment'];
  canDeleteAll?: boolean;
  onLikeComment: (commentId: string) => void;
  onLoginRequired: () => void;
}

const CommentThread: React.FC<CommentThreadProps> = ({
  comment, replies, auth, highlightId, onAddComment, onEditComment, onDeleteComment, canDeleteAll,
  onLikeComment, onLoginRequired,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  const isHighlighted = (c: Comment) => String(c.id) === highlightId;
  const hasHighlightedReply = replies.some(isHighlighted);
  useEffect(() => {
    if (hasHighlightedReply) setIsOpen(true);
  }, [hasHighlightedReply]);

  const itemProps = { auth, canDelete: canDeleteAll, onEdit: onEditComment, onDelete: onDeleteComment };

  const requireLogin = (action: () => void) => () =>
    auth.isAuthenticated ? action() : onLoginRequired();

  const startReply = (target: Comment) =>
    requireLogin(() => {
      setReplyTo(target);
      setIsOpen(true);
    });

  return (
    <div>
      <CommentItem
        comment={comment}
        {...itemProps}
        replyCount={replies.length}
        isHighlighted={isHighlighted(comment)}
        onLike={requireLogin(() => onLikeComment(comment.id))}
        onReply={startReply(comment)}
      />

      <div className="ml-10 sm:ml-12 space-y-3">
        {replies.length > 0 && (
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            className="mt-2 flex items-center gap-2 text-sm font-semibold text-gray-400 hover:text-white"
          >
            <CornerDownRight className="w-4 h-4" />
            {isOpen ? 'Hide replies' : `View ${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
          </button>
        )}

        {isOpen && replies.map((reply) => (
          <CommentItem
            key={reply.id}
            comment={reply}
            {...itemProps}
            isReply
            isHighlighted={isHighlighted(reply)}
            onLike={requireLogin(() => onLikeComment(reply.id))}
            onReply={startReply(reply)}
          />
        ))}

        {replyTo && (
          <div className="pt-2">
            <CommentForm
              key={replyTo.id}
              auth={auth}
              small
              autoFocus
              placeholder={`Reply to ${replyTo.author.username}...`}
              // Reply ki reply ho to naam sath likho, taake pata chale kis se baat hai
              initialText={replyTo.parentId ? `@${replyTo.author.username} ` : ''}
              onSubmit={async (content) => {
                await onAddComment(content, replyTo.id);
                setReplyTo(null);
              }}
              onCancel={() => setReplyTo(null)}
            />
            <button onClick={() => setReplyTo(null)} className="mt-1 ml-12 text-xs text-gray-500 hover:text-white">
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const CommentBox: React.FC<CommentBoxProps> = ({
  comments,
  auth,
  onAddComment,
  onEditComment,
  onDeleteComment,
  canDeleteAll,
  onLikeComment,
  onLoginRequired,
  isLoading = false,
  hasError = false,
  highlightId,
}) => {
  const repliesByParent = new Map<string, Comment[]>();
  comments.forEach((c) => {
    if (!c.parentId) return;
    const key = String(c.parentId);
    repliesByParent.set(key, [...(repliesByParent.get(key) ?? []), c]);
  });
  const topLevel = comments.filter((c) => !c.parentId);

  return (
    <div className="card p-4 sm:p-6">
      <h3 className="text-lg font-bold mb-4">Comments ({comments.length})</h3>

      {auth.isAuthenticated && (
        <div className="mb-6">
          <CommentForm auth={auth} placeholder="Write a comment..." onSubmit={(content) => onAddComment(content)} />
        </div>
      )}

      {topLevel.length === 0 ? (
        <p className="text-gray-500 text-center py-6 text-sm">
          {isLoading ? 'Loading...'
            : hasError ? 'Could not load comments'
            : auth.isAuthenticated ? 'Be the first to comment!'
            : 'Login to comment'}
        </p>
      ) : (
        <div className="space-y-5">
          {topLevel.map((comment) => (
            <CommentThread
              key={comment.id}
              comment={comment}
              replies={repliesByParent.get(String(comment.id)) ?? []}
              auth={auth}
              highlightId={highlightId}
              onAddComment={onAddComment}
              onEditComment={onEditComment}
              onDeleteComment={onDeleteComment}
              canDeleteAll={canDeleteAll}
              onLikeComment={onLikeComment}
              onLoginRequired={onLoginRequired}
            />
          ))}
        </div>
      )}
    </div>
  );
};
