import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PostComposer } from '../components/PostComposer';
import { PostFeed } from '../components/PostFeed';
import { RightSidebar } from '../components/RightSidebar';
import { AuthState, Category } from '../types/index';
import { apiService } from '../services/api';
import { usePostFeed } from '../hooks/usePostFeed';
import { AlertCircle, PenTool, Flame, TrendingUp, X } from 'lucide-react';

interface HomeProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

export const Home: React.FC<HomeProps> = ({ auth, onLoginRequired }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category'); // URL se category slug leta hai (e.g. ?category=tech)
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const feed = usePostFeed('feed', categoryFilter);

  useEffect(() => {
    setCurrentCategory(null);
    if (!categoryFilter) return;
    let cancelled = false;
    apiService.getCategoryBySlug(categoryFilter)
      .then((category) => { if (!cancelled) setCurrentCategory(category); })
      .catch((error) => console.error('Error fetching category:', error));
    return () => { cancelled = true; };
  }, [categoryFilter]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 lg:gap-14 max-w-[1040px] mx-auto">
      {/* Main Feed */}
      <div className="min-w-0 space-y-6">
        
        {/* Login user ko Facebook jaisa box, guest ya category par purana header */}
        {auth.user && !categoryFilter ? (
          <PostComposer user={auth.user} onPostCreated={feed.addPost} />
        ) : (
          <div className="card p-8 border border-gray-700 bg-gradient-to-br from-gray-900 via-gray-900 to-blue-900/20 bg-opacity-50 backdrop-blur-md rounded-2xl">
            <div className="mb-8">
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-400 via-blue-500 to-cyan-400 bg-clip-text text-transparent mb-3 flex items-center gap-3">
                {categoryFilter && currentCategory ? (
                  <>
                    <span className="text-4xl">{currentCategory.emoji}</span>
                    <span className="capitalize">{currentCategory.name}</span>
                  </>
                ) : (
                  'Your Feed'
                )}
              </h1>
              <p className="text-gray-300 text-lg font-light">
                {categoryFilter && currentCategory
                  ? `Exploring all thoughts and articles in ${currentCategory.name}`
                  : auth.isAuthenticated
                  ? 'Discover ideas and connect with creators'
                  : 'Join Ideary to see personalized ideas'}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-4">
              <div className="flex gap-4 flex-wrap">
                <button
                  onClick={() => navigate('/create')}
                  className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-blue-500/30"
                >
                  <PenTool className="w-5 h-5" />
                  Create Post
                </button>
              
                {!categoryFilter && (
                  <>
                    <button onClick={() => navigate('/trending')} className="flex items-center gap-2 px-8 py-3 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg transition-all border border-gray-600">
                      <Flame className="w-5 h-5 text-orange-400" />
                      Trending
                    </button>
                    <button onClick={() => navigate('/latest')} className="flex items-center gap-2 px-8 py-3 bg-gray-800 hover:bg-gray-700 text-white font-semibold rounded-lg transition-all border border-gray-600">
                      <TrendingUp className="w-5 h-5 text-green-400" />
                      Latest
                    </button>
                  </>
                )}
              </div>

              {/* Clear Filter Badge */}
              {categoryFilter && (
                <button 
                  onClick={() => navigate('/')}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full text-xs font-bold hover:bg-red-500/20 transition-all w-fit uppercase tracking-wider"
                >
                  <X className="w-3 h-3" />
                  Clear Filter: {categoryFilter}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Login Alert for Guests */}
        {!auth.isAuthenticated && (
          <div className="card p-4 border-l-4 border-blue-500 bg-blue-900/20 flex gap-3 rounded-xl">
            <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-200">Want to participate?</p>
              <p className="text-sm text-blue-100">
                Login to like, comment, and follow other creators.
              </p>
            </div>
          </div>
        )}

        <PostFeed
          feed={feed}
          auth={auth}
          emptyText={categoryFilter ? 'No posts in this category yet' : 'No posts yet'}
          onLoginRequired={onLoginRequired}
        />
      </div>

      <aside className="hidden lg:block">
        <RightSidebar auth={auth} onLoginRequired={onLoginRequired} />
      </aside>
    </div>
  );
};
