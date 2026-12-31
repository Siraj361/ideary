import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PostCard } from '../components/PostCard';
import { TrendingSection } from '../components/TrendingSection';
import { TrendingCreators } from '../components/TrendingCreators';
import { Post, AuthState } from '../types/index';
import { apiService } from '../services/api';
import { patchPosts, usePostUpdates } from '../hooks/usePostUpdates';
import { AlertCircle, PenTool, Flame, TrendingUp, X, LayoutGrid } from 'lucide-react';

interface HomeProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

export const Home: React.FC<HomeProps> = ({ auth, onLoginRequired }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category'); // URL se category slug leta hai (e.g. ?category=tech)
  
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentCategory, setCurrentCategory] = useState<any>(null); // Category details store karne ke liye

  // ✅ Posts fetch karne ka logic
  useEffect(() => {
    const fetchPosts = async () => {
      setIsLoading(true);
      try {
        if (categoryFilter) {
          // Jab category selected ho (Navbar se click karne par)
          const response = await apiService.getCategoryPosts(categoryFilter);
          
          // Aapka backend { category, posts } bhej raha hai
          setPosts(Array.isArray(response.posts) ? response.posts : []);
          setCurrentCategory(response.category);
        } else {
          // Default feed ke liye
          const response = await apiService.getPosts();
          // Check karein agar backend array bhej raha hai ya object
          const data = response.posts || response;
          setPosts(Array.isArray(data) ? data : []);
          setCurrentCategory(null);
        }
      } catch (error) {
        console.error('Error fetching posts:', error);
        setPosts([]);
        setCurrentCategory(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPosts();
  }, [categoryFilter]); // ✅ Jab bhi URL mein category badlegi, ye dubara chalega

  const { toggleLike, setCommentCount } = usePostUpdates((postId, changes) =>
    setPosts((prev) => patchPosts(prev, postId, changes))
  );

  const handleLoginRequired = () => {
    onLoginRequired();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto px-4 py-6">
      {/* Main Feed */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Dynamic Header Section */}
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

        {/* Posts List / Loading State */}
        {isLoading ? (
          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="card p-6 animate-pulse bg-gray-800/50 rounded-xl h-48 border border-gray-800" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="card p-16 text-center border border-gray-800 rounded-2xl bg-gray-900/30">
            <div className="bg-gray-800 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-700">
              <LayoutGrid className="w-8 h-8 text-gray-500" />
            </div>
            <p className="text-gray-400 text-lg mb-4">No posts found in this category yet.</p>
            <button 
              onClick={() => navigate('/')}
              className="text-blue-400 hover:text-blue-300 font-medium underline underline-offset-4"
            >
              Back to all posts
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                auth={auth}
                onLike={toggleLike}
                onCommentAdded={setCommentCount}
                onLoginRequired={handleLoginRequired}
              />
            ))}
          </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="hidden lg:block">
        <div className="sticky top-24 space-y-6">
          <TrendingCreators
            auth={auth}
            onFollowClick={handleLoginRequired}
          />
          <TrendingSection />
          
          {!auth.isAuthenticated && (
            <div className="card p-6 text-center border border-gray-800 bg-gray-900/50 rounded-2xl backdrop-blur-sm">
              <h3 className="text-lg font-bold mb-3 text-white">Join Ideary Today</h3>
              <p className="text-gray-400 text-sm mb-4 leading-relaxed">
                Start sharing your ideas and connecting with brilliant creators globally.
              </p>
              <button
                onClick={onLoginRequired}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-600/20"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};