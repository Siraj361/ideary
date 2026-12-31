import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Heart } from 'lucide-react';
import { Post, AuthState } from '../types/index';
import { apiService } from '../services/api';
import { recordView } from '../services/views';
import { useComments } from '../hooks/useComments';
import { usePostUpdates } from '../hooks/usePostUpdates';
import { CommentBox } from '../components/CommentBox';
import { PostMenu } from '../components/PostMenu';
import { ShareButton } from '../components/ShareButton';
import { UserStatusDot } from '../components/UserStatusDot';
import { formatRelativeTime } from '../utils/time';
import { getImageUrl } from '../utils/imageUrl';
import { CategoryBadge } from './CategoryBadge';

interface PostDetailProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

export const PostDetail: React.FC<PostDetailProps> = ({ auth, onLoginRequired }) => {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const {
    comments,
    isLoading: isCommentsLoading,
    hasError: hasCommentsError,
    addComment,
    editComment,
    deleteComment,
    toggleLike: toggleCommentLike,
  } = useComments(postId ?? null);

  useEffect(() => {
    const fetchPostData = async () => {
      if (!postId) return;
      setIsLoading(true);
      try {
        const postData = await apiService.getPost(postId);
        setPost(postData);
        if (postData) recordView(postId, auth.user?.id);
      } catch (error) {
        console.error('Error fetching post data:', error);
        setPost(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchPostData();
  }, [postId]);

  const { toggleLike } = usePostUpdates((id, changes) =>
    setPost((prev) =>
      prev && String(prev.id) === String(id) ? changes && { ...prev, ...changes } : prev
    )
  );

  const handleLike = () => {
    if (!auth.isAuthenticated) {
      onLoginRequired();
      return;
    }
    if (post) toggleLike(post.id);
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="animate-pulse">
          <div className="h-10 w-24 bg-gray-800 rounded mb-6" />
          <div className="card p-8 bg-gray-900 rounded-xl">
            <div className="h-64 bg-gray-800 rounded-lg mb-6" />
            <div className="h-8 bg-gray-800 rounded w-3/4 mb-4" />
            <div className="h-4 bg-gray-800 rounded w-full mb-2" />
            <div className="h-4 bg-gray-800 rounded w-5/6" />
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <h2 className="text-3xl font-bold mb-4 text-white">Post not found</h2>
        <p className="text-gray-400 mb-8">The post you are looking for doesn't exist or has been removed.</p>
        <button onClick={() => navigate('/')} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Back Button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors group"
      >
        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        <span>Back</span>
      </button>

      {/* Main Post Card */}
      <div className="card bg-gray-900 border border-gray-800 p-8 mb-8 rounded-2xl shadow-xl">
        {/* Category Header */}
        <div className="mb-4">
          <CategoryBadge category={post.category} />
        </div>

        {/* Author Header */}
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-gray-800">
          <div className="relative">
            {post.author?.avatar ? (
              <img
                src={getImageUrl(post.author.avatar)}
                alt={post.author.username}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-blue-500/20"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center text-white font-bold text-xl">
                {post.author?.username?.charAt(0)?.toUpperCase() || '?'}
              </div>
            )}
            <UserStatusDot
              userId={post.author?.id}
              isOnline={post.author?.isOnline}
              className="absolute bottom-0 right-0 ring-2 ring-gray-900"
            />
          </div>
          
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-lg text-white leading-tight">
                  {post.author?.username || 'Anonymous'}
                </h4>
                <p className="text-sm text-gray-500">
                  {formatRelativeTime(post.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {post.type && (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                    post.type === 'article' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'
                  }`}>
                    {post.type}
                  </span>
                )}
                <PostMenu post={post} auth={auth} onDeleted={() => navigate('/', { replace: true })} />
              </div>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <article>
          {post.title && (
            <h1 className="text-3xl md:text-4xl font-extrabold mb-6 text-white leading-tight">
              {post.title}
            </h1>
          )}
          {post.content && (
            <div className="text-lg text-gray-300 mb-8 leading-relaxed whitespace-pre-wrap break-words">
              {post.content}
            </div>
          )}
          {post.image && (
            <img
              src={getImageUrl(post.image)}
              alt={post.title || 'Post photo'}
              className="w-full max-h-[80vh] object-contain rounded-xl mb-8 bg-black"
            />
          )}
        </article>

        {/* Stats Row */}
        <div className="flex gap-10 py-6 border-t border-b border-gray-800/50 mb-8">
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-white">{post.likes}</span>
            <span className="text-gray-500 text-xs uppercase tracking-widest font-semibold">Likes</span>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-white">{comments.length}</span>
            <span className="text-gray-500 text-xs uppercase tracking-widest font-semibold">Comments</span>
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-bold text-white">{post.views || 0}</span>
            <span className="text-gray-500 text-xs uppercase tracking-widest font-semibold">Views</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4 mb-10">
          <button
            onClick={handleLike}
            className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold transition-all ${
              post.isLiked
                ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <Heart className={`w-5 h-5 ${post.isLiked ? 'fill-current' : ''}`} />
            {post.isLiked ? 'Liked' : 'Like'}
          </button>
          
          <ShareButton
            post={post}
            isLoggedIn={auth.isAuthenticated}
            className="flex items-center gap-2 px-8 py-3 rounded-xl font-bold bg-gray-800 text-gray-300 hover:bg-gray-700 transition-all"
          />
        </div>

        {/* Author Bio Card */}
        <div className="bg-gray-800/40 border border-gray-700/50 rounded-xl p-6">
          <h5 className="text-gray-500 text-xs uppercase tracking-widest font-bold mb-3">About the author</h5>
          <h4 className="font-bold text-white mb-2 text-lg">{post.author?.username}</h4>
          <p className="text-gray-400 text-sm leading-relaxed mb-4">
            {post.author?.bio || 'This author hasn\'t added a bio yet.'}
          </p>
          <div className="flex gap-6">
            <div className="text-sm">
              <span className="font-bold text-white">{post.author?.followers ?? 0}</span>
              <span className="text-gray-500 ml-1">Followers</span>
            </div>
            <div className="text-sm">
              <span className="font-bold text-white">{post.author?.following ?? 0}</span>
              <span className="text-gray-500 ml-1">Following</span>
            </div>
          </div>
        </div>
      </div>

      {/* Comments Section */}
      <div className="mt-12">
        <CommentBox
          comments={comments}
          auth={auth}
          onAddComment={addComment}
          onEditComment={editComment}
          onDeleteComment={deleteComment}
          canDeleteAll={String(auth.user?.id) === String(post.author?.id)}
          onLikeComment={toggleCommentLike}
          onLoginRequired={onLoginRequired}
          isLoading={isCommentsLoading}
          hasError={hasCommentsError}
          highlightId={searchParams.get('comment')}
        />
      </div>
    </div>
  );
};