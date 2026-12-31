import { TrendingUp } from 'lucide-react';
import { useState, useEffect } from 'react';
import { apiService } from '../services/api';

export const TrendingSection: React.FC = () => {
  const [trending, setTrending] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTrending = async () => {
      setIsLoading(true);
      try {
        const topics = await apiService.getTrendingTopics();
        setTrending(Array.isArray(topics) ? topics : []);
      } catch (error) {
        console.error('Error fetching trending topics:', error);
        setTrending([]);
      }
      setIsLoading(false);
    };
    fetchTrending();
  }, []);

  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="w-5 h-5 text-blue-500" />
        <h3 className="text-xl font-bold">Trending Now</h3>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-800 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {trending.map((topic) => (
            <a
              key={topic}
              href="#"
              className="block p-3 rounded-lg hover:bg-gray-800 transition-colors group"
            >
              <p className="font-semibold text-white group-hover:text-blue-400">{topic}</p>
              <p className="text-sm text-gray-500">Trending Worldwide</p>
            </a>
          ))}
        </div>
      )}

      <button className="w-full mt-6 btn-secondary">View All Trends</button>
    </div>
  );
};
