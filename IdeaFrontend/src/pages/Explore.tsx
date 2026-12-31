import { Compass } from 'lucide-react';

export const Explore: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="card p-8">
        <div className="flex items-center gap-3 mb-4">
          <Compass className="w-6 h-6 text-blue-400" />
          <h1 className="text-3xl font-bold">Explore</h1>
        </div>
        <p className="text-gray-400">Discover trending ideas, fresh posts, and curated content from the Ideary community.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="text-xl font-semibold mb-3">Trending Topics</h2>
          <div className="flex flex-wrap gap-3">
            {['#Creativity', '#ProductDesign', '#Startup', '#AI', '#WebDev'].map((topic) => (
              <span key={topic} className="px-4 py-2 rounded-full bg-gray-800 text-gray-200 text-sm">{topic}</span>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="text-xl font-semibold mb-3">Recommended</h2>
          <div className="space-y-4 text-gray-400">
            <p>Profiles you may want to follow.</p>
            <p>Ideas with high engagement and trending reactions.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
