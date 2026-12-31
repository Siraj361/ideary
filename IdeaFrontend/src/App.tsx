import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { Layout } from './layout/Layout';
import { Home } from './pages/Home';
import { PostDetail } from './pages/PostDetail';
import { Messages } from './pages/Messages';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { CreatePost } from './pages/CreatePost';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';
import { Trending } from './pages/Trending';
import { Latest } from './pages/Latest';
import { Notifications } from './pages/Notifications';
import { AuthState, User } from './types/index';
import { apiService } from './services/api';
import { connectSocket, disconnectSocket, onSessionExpired } from './services/socket';

const hasValidToken = () => {
  const token = localStorage.getItem('token');
  const expiry = localStorage.getItem('tokenExpiry');

  if (!token || !expiry) {
    return false;
  }

  const expiryTime = Number(expiry);
  return !Number.isNaN(expiryTime) && Date.now() <= expiryTime;
};

function AppContent() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState<AuthState>(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser && hasValidToken()) {
      try {
        return {
          isAuthenticated: true,
          user: JSON.parse(savedUser),
        };
      } catch {
        localStorage.removeItem('user');
        return { isAuthenticated: false, user: null };
      }
    }

    localStorage.removeItem('user');
    return { isAuthenticated: false, user: null };
  });

  const handleLoginSuccess = () => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setAuth({
        isAuthenticated: true,
        user: JSON.parse(savedUser),
      });
    }
  };

  const handleRegisterSuccess = () => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setAuth({
        isAuthenticated: true,
        user: JSON.parse(savedUser),
      });
    }
  };

  // Profile badalne par poori app mein naya data dikhe
  const handleUserUpdate = (user: User) => {
    localStorage.setItem('user', JSON.stringify(user));
    setAuth({ isAuthenticated: true, user });
  };

  const handleLogout = () => {
    apiService.logout();
    localStorage.removeItem('user');
    setAuth({ isAuthenticated: false, user: null });
    navigate('/');
  };

  const handleLoginRequired = () => {
    navigate('/login');
  };

  // Socket login ke sath connect, logout ke sath disconnect
  const userId = auth.user?.id;
  useEffect(() => {
    if (!userId) return;
    const stopWatching = onSessionExpired(() => {
      handleLogout();
      navigate('/login');
    });
    connectSocket();
    return () => {
      stopWatching();
      disconnectSocket();
    };
  }, [userId]);

  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, []);

  if (showSplash) {
    return (
      <div className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-br from-gray-950 via-gray-900 to-black flex items-center justify-center">
        <div className="w-full h-full flex flex-col items-center justify-center gap-8 px-6">
          <div className="relative w-96 h-96">
            <img
              src="/assets/he.png"
              alt="Ideary splash"
              className="w-full h-full object-cover rounded-2xl shadow-2xl"
              style={{
                boxShadow: '0 0 60px rgba(59, 130, 246, 0.6), 0 0 100px rgba(147, 51, 234, 0.4)',
              }}
            />
          </div>
          
          <div className="text-center max-w-md animate-fade-in">
            <h1 className="text-4xl font-bold text-white mb-3">Welcome to Ideary</h1>
            <p className="text-gray-300 text-lg leading-relaxed">
              Share your ideas, connect with creators, and inspire the world. 
              A platform where creativity meets community.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Layout
      auth={auth}
      onLogout={handleLogout}
      onLoginClick={handleLoginRequired}
    >
      <Routes>
        <Route
          path="/"
          element={
            <Home
              auth={auth}
              onLoginRequired={handleLoginRequired}
            />
          }
        />
        <Route
          path="/post/:postId"
          element={
            <PostDetail
              auth={auth}
              onLoginRequired={handleLoginRequired}
            />
          }
        />
        <Route path="/messages" element={<Messages auth={auth} onLogout={handleLogout} />} />
        <Route
          path="/notifications"
          element={<Notifications auth={auth} onLoginRequired={handleLoginRequired} />}
        />
        <Route
          path="/login"
          element={<Login onLoginSuccess={handleLoginSuccess} />}
        />
        <Route
          path="/register"
          element={<Register onRegisterSuccess={handleRegisterSuccess} />}
        />
        <Route
          path="/create"
          element={<CreatePost auth={auth} />}
        />
        <Route
          path="/profile/:userId"
          element={
            <Profile
              auth={auth}
              onLoginRequired={handleLoginRequired}
              onUserUpdate={handleUserUpdate}
            />
          }
        />
        <Route
          path="/settings"
          element={
            <Settings
              auth={auth}
              onUserUpdate={handleUserUpdate}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/trending"
          element={
            <Trending
              auth={auth}
              onLoginRequired={handleLoginRequired}
            />
          }
        />
        <Route
          path="/latest"
          element={
            <Latest
              auth={auth}
              onLoginRequired={handleLoginRequired}
            />
          }
        />
        <Route
          path="*"
          element={
            <div className="text-center py-12">
              <h1 className="text-2xl font-bold mb-4">Page not found</h1>
              <button
                onClick={() => navigate('/')}
                className="btn-primary"
              >
                Back to Home
              </button>
            </div>
          }
        />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
