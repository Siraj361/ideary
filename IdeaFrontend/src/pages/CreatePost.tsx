import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightbulb, FileText, Send, Loader } from 'lucide-react';
import { AuthState } from '../types/index';
import { apiService } from '../services/api';
import { getImageUrl } from '../utils/imageUrl';
import { CategoryBadge } from './CategoryBadge';

interface CreatePostProps {
  auth: AuthState;
}

export const CreatePost: React.FC<CreatePostProps> = ({ auth }) => {
  const navigate = useNavigate();
  const [postType, setPostType] = useState<'idea' | 'article'>('idea');
  const [title, setTitle] = useState('');
  const [, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('');
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCategoriesLoading(true);
    apiService.getCategories()
      .then((cats) => {
        setCategories(cats);
        if (cats.length > 0) setSelectedCategorySlug(cats[0].slug);
      })
      .catch((err) => console.error('Categories fetch failed', err))
      .finally(() => setCategoriesLoading(false));
  }, []);

  if (!auth.isAuthenticated || !auth.user) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Please login to create posts</h2>
        <button onClick={() => navigate('/login')} className="btn-primary">
          Go to Login
        </button>
      </div>
    );
  }

  const getPlainText = () => editorRef.current?.innerText || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const plainText = getPlainText().trim();
    if (!plainText) return;
    if (postType === 'article' && !title.trim()) return;
    if (!selectedCategorySlug) return;

    setIsLoading(true);
    try {
      await apiService.createPost({
        type: postType,
        title: postType === 'article' ? title : undefined,
        content: plainText,
        categorySlug: selectedCategorySlug,
        author: auth.user as NonNullable<typeof auth.user>,
      });
      navigate(`/profile/${auth.user!.id}`);
    } catch (err) {
      console.error('Failed to create post', err);
    } finally {
      setIsLoading(false);
    }
  };

  const updateContent = () => {
    setContent(editorRef.current?.innerText || '');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8 text-white">Create New Post</h1>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Post Type Selector */}
        <div className="card p-6 bg-gray-900 border border-gray-800 rounded-2xl">
          <p className="text-sm font-medium text-gray-400 mb-4">Post Type</p>
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setPostType('idea')}
              className={`p-6 rounded-xl border-2 transition-all flex flex-col items-center ${
                postType === 'idea'
                  ? 'border-purple-500 bg-purple-900/20 text-white'
                  : 'border-gray-800 text-gray-500 hover:border-gray-700'
              }`}
            >
              <Lightbulb className={`w-8 h-8 mb-3 ${postType === 'idea' ? 'text-purple-400' : ''}`} />
              <p className="font-semibold">Idea</p>
              <p className="text-xs mt-1 opacity-60 text-center">Quick thoughts & insights</p>
            </button>

            <button
              type="button"
              onClick={() => setPostType('article')}
              className={`p-6 rounded-xl border-2 transition-all flex flex-col items-center ${
                postType === 'article'
                  ? 'border-blue-500 bg-blue-900/20 text-white'
                  : 'border-gray-800 text-gray-500 hover:border-gray-700'
              }`}
            >
              <FileText className={`w-8 h-8 mb-3 ${postType === 'article' ? 'text-blue-400' : ''}`} />
              <p className="font-semibold">Article</p>
              <p className="text-xs mt-1 opacity-60 text-center">Long-form stories</p>
            </button>
          </div>
        </div>

        {/* Category Selector */}
        <div className="card p-6 bg-gray-900 border border-gray-800 rounded-2xl">
          <p className="text-sm font-medium text-gray-400 mb-4">Category</p>
          {categoriesLoading ? (
            <div className="flex items-center gap-2 text-gray-500 text-sm">
              <Loader className="w-4 h-4 animate-spin" />
              Loading categories...
            </div>
          ) : categories.length === 0 ? (
            <p className="text-gray-500 text-sm">No categories found</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategorySlug(cat.slug)}
                  className={`transition-all rounded-full ${
                    selectedCategorySlug === cat.slug
                      ? 'ring-2 ring-offset-2 ring-offset-gray-900 scale-105'
                      : 'opacity-50 hover:opacity-80'
                  }`}
                  style={
                    selectedCategorySlug === cat.slug
                      ? { '--tw-ring-color': cat.color } as React.CSSProperties
                      : {}
                  }
                >
                  <CategoryBadge category={cat} size="md" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Title Field (only for article) */}
        {postType === 'article' && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">Article Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your article a catchy title..."
              className="w-full bg-gray-900 border border-gray-800 rounded-xl p-4 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-lg outline-none"
              required={postType === 'article'}
            />
          </div>
        )}

        {/* Content Editor */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">
            {postType === 'idea' ? 'Share your idea' : 'Write your content'}
          </label>
          <div
            ref={editorRef}
            contentEditable
            onInput={updateContent}
            data-placeholder="Start typing here..."
            className="w-full bg-gray-900 border border-gray-800 rounded-xl p-4 min-h-[300px] text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all outline-none whitespace-pre-wrap"
            suppressContentEditableWarning
          />
          <div className="flex justify-between items-center text-xs text-gray-500 mt-2">
            <p>{getPlainText().length} characters</p>
            <p>Plain text mode active</p>
          </div>
        </div>

        {/* Author Info */}
        <div className="card p-4 flex items-center gap-4 bg-gray-900/50 border border-gray-800 rounded-xl">
          {auth.user.avatar ? (
            <img
              src={getImageUrl(auth.user.avatar)}
              alt={auth.user.username}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-white font-bold">
              {auth.user.username.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-white text-sm">{auth.user.username}</p>
            <p className="text-xs text-gray-500">Posting to your profile</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex-1 px-6 py-3 rounded-xl font-bold bg-gray-800 text-gray-300 hover:bg-gray-700 transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={
              isLoading ||
              !getPlainText().trim() ||
              (postType === 'article' && !title.trim()) ||
              !selectedCategorySlug
            }
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? (
              <>
                <Loader className="w-5 h-5 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Publish {postType === 'article' ? 'Article' : 'Idea'}
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
};