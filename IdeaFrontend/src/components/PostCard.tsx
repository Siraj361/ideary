import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Post, AuthState } from '../types/index';
import { Eye, MessageCircle, ThumbsUp } from 'lucide-react';
import { UserStatusDot } from './UserStatusDot';
import { CommentBox } from './CommentBox';
import { useComments } from '../hooks/useComments';
import { useViewTracking } from '../hooks/useViewTracking';
import { formatRelativeTime } from '../utils/time';
import { Avatar } from './Avatar';
import { PostMenu } from './PostMenu';
import { ShareButton } from './ShareButton';
import { getImageUrl } from '../utils/imageUrl';

interface PostCardProps {
  post: Post;
  auth: AuthState;
  onLike: (postId: string) => void;
  onLoginRequired: () => void;
  onCommentAdded?: (postId: string, commentCount: number) => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, auth, onLike, onLoginRequired, onCommentAdded }) => {
  const viewRef = useViewTracking(post.id, auth.user?.id);
  const [showComments, setShowComments] = useState(false);
  const { comments, isLoading, hasError, addComment, editComment, deleteComment, toggleLike } = useComments(showComments ? post.id : null);

  const handleLike = () => {
    if (!auth.isAuthenticated) {
      onLoginRequired();
      return;
    }
    onLike(post.id);
  };

  const handleToggleComments = () => {
    if (!auth.isAuthenticated) {
      onLoginRequired();
      return;
    }
    setShowComments((prev) => !prev);
  };

  const handleAddComment = async (content: string, parentId?: string) => {
    onCommentAdded?.(post.id, await addComment(content, parentId));
  };

  const handleDeleteComment = async (commentId: string) => {
    onCommentAdded?.(post.id, await deleteComment(commentId));
  };

  return (
    <div ref={viewRef} className="card p-6 hover:border-gray-700 hover:shadow-xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-4">
        <div className="relative">
          <Avatar username={post.author.username} avatar={post.author.avatar} className="w-12 h-12 text-lg" />
          <UserStatusDot
            userId={post.author.id}
            isOnline={post.author.isOnline}
            className="absolute bottom-0 right-0 ring-2 ring-black"
          />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2">
            <Link
              to={`/profile/${post.author.id}`}
              className="font-semibold text-white hover:text-blue-400"
            >
              {post.author.username}
            </Link>
            <div className="flex items-center gap-1">
              <p className="text-sm text-gray-500">{formatRelativeTime(post.createdAt)}</p>
              <PostMenu post={post} auth={auth} />
            </div>
          </div>
          <div className="mt-2">
            {post.type === 'article' && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-900 text-blue-200">
                Article
              </span>
            )}
            {post.type === 'idea' && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-900 text-purple-200">
                Idea
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <Link to={`/post/${post.id}`} className="group">
        {post.title && (
          <h3 className="text-xl font-bold text-white mb-3 group-hover:text-blue-400">
            {post.title}
          </h3>
        )}
        {post.content && (
          <p className="text-gray-300 mb-4 line-clamp-3 group-hover:text-gray-200">
            {post.content}
          </p>
        )}
        {post.image && (
          <img
            src={getImageUrl(post.image)}
            alt={post.title || 'Post photo'}
            loading="lazy"
            className="w-full max-h-[500px] object-cover rounded-lg mb-4"
          />
        )}
      </Link>

      {/* Stats */}
      <div className="flex flex-wrap gap-x-6 gap-y-1 mb-4 pt-4 border-t border-gray-800 text-sm text-gray-500">
        <span>{post.likes} likes</span>
        <span>{post.comments} comments</span>
        <span className="flex items-center gap-1"><Eye className="w-4 h-4" />{post.views ?? 0} views</span>
        {Boolean(post.shares) && <span>{post.shares} {post.shares === 1 ? 'share' : 'shares'}</span>}
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2 border-t border-gray-800">
        <button
          onClick={handleLike}
          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg transition-all ${
            post.isLiked
              ? 'bg-blue-500/10 text-blue-400 hover:bg-blue-500/20'
              : 'hover:bg-gray-800 text-gray-400 hover:text-blue-400'
          }`}
        >
          <ThumbsUp
            className={`w-5 h-5 ${
              post.isLiked
                ? 'fill-blue-500 text-blue-500'
                : 'text-gray-400 group-hover:text-blue-500'
            }`}
          />
          <span>{post.isLiked ? 'Liked' : 'Like'}</span>
        </button>
        <button
          onClick={handleToggleComments}
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-gray-800 group transition-colors text-gray-400 hover:text-blue-400"
        >
          <MessageCircle className="w-5 h-5" />
          <span>{showComments ? 'Hide' : 'Comment'}</span>
        </button>
        <ShareButton
          post={post}
          isLoggedIn={auth.isAuthenticated}
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-green-500"
        />
      </div>

      {showComments && (
        <div className="mt-4">
          <CommentBox
            comments={comments}
            auth={auth}
            onAddComment={handleAddComment}
            onEditComment={editComment}
            onDeleteComment={handleDeleteComment}
            canDeleteAll={String(auth.user?.id) === String(post.author.id)}
            onLikeComment={toggleLike}
            onLoginRequired={onLoginRequired}
            isLoading={isLoading}
            hasError={hasError}
          />
        </div>
      )}
    </div>
  );
};
