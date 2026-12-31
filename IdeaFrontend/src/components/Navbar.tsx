import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PenTool, LogOut, Home, User as UserIcon, Settings, ChevronDown, MessageCircle, Menu, X, Grid, Bell } from 'lucide-react';
import { AuthState } from '../types/index';
import { UserStatusDot } from './UserStatusDot';
import { getImageUrl } from '../utils/imageUrl';
import { apiService } from '../services/api';
import { useUnreadCount } from '../hooks/useUnreadCount';

interface NavbarProps {
  auth: AuthState;
  onLogout: () => void;
  onLoginClick: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ auth, onLogout, onLoginClick }) => {
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [showMobileCategories, setShowMobileCategories] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const unreadCount = useUnreadCount('messages', auth.user?.id);
  const notificationCount = useUnreadCount('notifications', auth.user?.id);
  const categoriesRef = useRef<HTMLDivElement>(null);

  // Categories load karna
  useEffect(() => {
    apiService.getCategories()
      .then((data: any) => {
        const cats = Array.isArray(data) ? data : data.categories || [];
        setCategories(cats);
      })
      .catch(console.error);
  }, []);

  // Outside click handler for desktop categories
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (categoriesRef.current && !categoriesRef.current.contains(e.target as Node)) {
        setShowCategories(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  
  const closeMenus = () => {
    setIsMobileMenuOpen(false);
    setShowUserMenu(false);
    setShowCategories(false);
    setShowMobileCategories(false);
  };

  const handleCategoryClick = (slug: string) => {
    navigate(`/?category=${slug}`);
    closeMenus();
  };

  return (
    <nav className="sticky top-0 z-50 bg-gray-900 border-b border-gray-800 backdrop-blur-md bg-opacity-95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* 1. Left - Logo */}
          <Link to="/" className="flex items-center gap-2" onClick={closeMenus}>
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shadow-lg shadow-blue-900/20 bg-gray-800">
              <img src="/assets/logo.png" alt="Logo" className="w-6 h-6 object-contain" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Ideary</span>
          </Link>

          {/* 2. Center - Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-6">
            <NavLink to="/" icon={<Home className="w-5 h-5" />} label="Home" />

            {auth.isAuthenticated && (
              <NavLink to="/messages" icon={<MessageCircle className="w-5 h-5" />} label="Messages" badge={unreadCount} />
            )}

            {/* Desktop Categories Dropdown */}
            <div className="relative" ref={categoriesRef}>
              <button
                onClick={() => setShowCategories(!showCategories)}
                className="flex items-center gap-2 text-gray-400 hover:text-white font-medium transition-colors"
              >
                <Grid className="w-5 h-5" />
                <span className="text-sm">Categories</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showCategories ? 'rotate-180' : ''}`} />
              </button>

              {showCategories && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl py-2 z-50">
                  {categories.length === 0 ? (
                    <div className="px-4 py-2 text-sm text-gray-500 italic text-center">No categories found</div>
                  ) : (
                    categories.map((cat) => (
                      <button
                        key={cat.slug}
                        onClick={() => handleCategoryClick(cat.slug)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:bg-gray-800 transition-colors group"
                      >
                        <span className="text-lg">{cat.emoji}</span>
                        <div className="flex flex-col items-start">
                          {/* ✅ Text White and no post count */}
                          <span className="font-medium text-white group-hover:text-blue-400 transition-colors">
                            {cat.name}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {auth.isAuthenticated && (
              <>
                <NavLink to="/create" icon={<PenTool className="w-5 h-5" />} label="Create" />
                <NavLink to={`/profile/${auth.user?.id}`} icon={<UserIcon className="w-5 h-5" />} label="Profile" />
              </>
            )}
          </div>

          {/* 3. Right - User Actions */}
          <div className="flex items-center gap-2">
            {auth.isAuthenticated ? (
              <>
                <Link
                  to="/notifications"
                  onClick={closeMenus}
                  title="Notifications"
                  aria-label="Notifications"
                  className="flex items-center gap-1 p-2 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  <Badge count={notificationCount} />
                </Link>
                <div className="relative hidden sm:block">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-gray-800 transition-all border border-gray-700"
                  >
                    <div className="relative">
                      {auth.user?.avatar ? (
                        <img
                          src={getImageUrl(auth.user.avatar)}
                          className="w-7 h-7 rounded-full object-cover"
                          alt="Avatar"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-[10px] font-bold text-white">
                          {auth.user?.username?.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <UserStatusDot userId={auth.user?.id} className="absolute -bottom-0.5 -right-0.5 ring-2 ring-gray-900" />
                    </div>
                    <span className="text-sm font-medium text-white hidden md:block">
                      {auth.user?.username}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl py-2 z-50">
                      <MenuButton onClick={() => { navigate(`/profile/${auth.user?.id}`); closeMenus(); }} icon={<UserIcon className="w-4 h-4" />} label="Profile" />
                      <MenuButton onClick={() => { navigate('/settings'); closeMenus(); }} icon={<Settings className="w-4 h-4" />} label="Settings" />
                      <hr className="my-1 border-gray-800" />
                      <MenuButton onClick={() => { onLogout(); closeMenus(); }} icon={<LogOut className="w-4 h-4" />} label="Logout" variant="danger" />
                    </div>
                  )}
                </div>

                <button
                  onClick={toggleMobileMenu}
                  className="lg:hidden p-2 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
                >
                  {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </>
            ) : (
              <button onClick={onLoginClick} className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-full text-sm font-bold transition-colors">
                Login
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Mobile Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-gray-900 border-b border-gray-800 overflow-y-auto max-h-[calc(100vh-64px)]">
          <div className="px-4 pt-2 pb-6 space-y-1">
            <MobileLink to="/" icon={<Home className="w-5 h-5" />} label="Home" onClick={closeMenus} />

            {auth.isAuthenticated && (
              <MobileLink to="/messages" icon={<MessageCircle className="w-5 h-5" />} label="Messages" badge={unreadCount} onClick={closeMenus} />
            )}

            {/* Mobile Categories Toggle */}
            <div className="space-y-1">
              <button
                onClick={() => setShowMobileCategories(!showMobileCategories)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-gray-300 hover:bg-gray-800 transition-all"
              >
                <div className="flex items-center gap-4">
                  <Grid className="w-5 h-5 text-gray-500" />
                  <span className="font-medium text-white">Categories</span>
                </div>
                <ChevronDown className={`w-4 h-4 transition-transform ${showMobileCategories ? 'rotate-180' : ''}`} />
              </button>

              {showMobileCategories && (
                <div className="pl-12 pr-4 pb-2 space-y-1 animate-in slide-in-from-top-2 duration-200">
                  {categories.length === 0 ? (
                    <p className="py-2 text-xs text-gray-500 italic">No categories available</p>
                  ) : (
                    categories.map((cat) => (
                      <button
                        key={cat.slug}
                        onClick={() => handleCategoryClick(cat.slug)}
                        className="w-full flex items-center gap-3 py-2.5 text-sm font-medium text-white hover:text-blue-400 transition-colors"
                      >
                        <span>{cat.emoji}</span>
                        <span>{cat.name}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {auth.isAuthenticated && (
              <>
                <MobileLink to="/create" icon={<PenTool className="w-5 h-5" />} label="Create Idea" onClick={closeMenus} />
                <MobileLink to={`/profile/${auth.user?.id}`} icon={<UserIcon className="w-5 h-5" />} label="My Profile" onClick={closeMenus} />
                <MobileLink to="/settings" icon={<Settings className="w-5 h-5" />} label="Settings" onClick={closeMenus} />

                <div className="pt-4 border-t border-gray-800">
                  <button
                    onClick={() => { onLogout(); closeMenus(); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 bg-red-400/5 hover:bg-red-400/10 transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                    <span className="font-medium">Logout</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

// Sub-components
const Badge = ({ count = 0 }: { count?: number }) =>
  count > 0 ? (
    <span className="min-w-[1.25rem] h-5 px-1.5 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
      {count > 99 ? '99+' : count}
    </span>
  ) : null;

const NavLink = ({ to, icon, label, badge }: { to: string; icon: any; label: string; badge?: number }) => (
  <Link to={to} className="flex items-center gap-2 text-gray-400 hover:text-white font-medium transition-colors group">
    <span className="group-hover:scale-110 transition-transform">{icon}</span>
    <span className="text-sm">{label}</span>
    <Badge count={badge} />
  </Link>
);

const MobileLink = ({ to, icon, label, badge, onClick }: { to: string; icon: any; label: string; badge?: number; onClick: () => void }) => (
  <Link
    to={to}
    onClick={onClick}
    className="flex items-center gap-4 px-4 py-3 rounded-xl text-gray-300 hover:text-white hover:bg-gray-800 transition-all"
  >
    <span className="text-gray-500">{icon}</span>
    <span className="font-medium text-white">{label}</span>
    <Badge count={badge} />
  </Link>
);

const MenuButton = ({ onClick, icon, label, variant = 'default' }: { onClick: any; icon: any; label: string; variant?: 'default' | 'danger' }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
      variant === 'danger' ? 'text-red-400 hover:bg-red-500/10' : 'text-gray-300 hover:bg-gray-800'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);