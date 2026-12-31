import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Bell, ChevronDown, Clock, Flame, Home, LayoutGrid, LogOut, LucideIcon, MessageCircle, Search, Settings } from 'lucide-react';
import { AuthState, Category } from '../types/index';
import { apiService } from '../services/api';
import { useUnreadCount } from '../hooks/useUnreadCount';
import { Avatar } from './Avatar';
import { SearchBox } from './SearchBox';
import { UserStatusDot } from './UserStatusDot';

interface NavbarProps {
  auth: AuthState;
  onLogout: () => void;
  onLoginClick: () => void;
}

const TABS = [
  { to: '/',         label: 'Home',     icon: Home },
  { to: '/trending', label: 'Trending', icon: Flame },
  { to: '/latest',   label: 'Latest',   icon: Clock },
];

type Menu = 'categories' | 'user' | 'search';

// Facebook jaisa navbar: search | icons | messages, bell, pic.
// Mobile par icons Instagram ki tarah neeche hote hain.
export const Navbar: React.FC<NavbarProps> = ({ auth, onLogout, onLoginClick }) => {
  const { pathname, search } = useLocation();
  const [menu, setMenu] = useState<Menu | null>(null); // ek waqt mein ek hi menu khulta hai
  const [categories, setCategories] = useState<Category[]>([]);
  const messageCount = useUnreadCount('messages', auth.user?.id);
  const notificationCount = useUnreadCount('notifications', auth.user?.id);

  const user = auth.user;
  const profilePath = `/profile/${user?.id}`;
  const activeCategory = pathname === '/' ? new URLSearchParams(search).get('category') : null;
  const isActive = (path: string) => pathname === path && !activeCategory;

  useEffect(() => {
    apiService.getCategories().then(setCategories).catch(console.error);
  }, []);

  // Page badle, bahar click ho ya Esc dabe to menu band
  useEffect(() => setMenu(null), [pathname, search]);
  useEffect(() => {
    if (!menu) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!(e.target as Element).closest('[data-menu]')) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(null);
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const toggle = (name: Menu) => setMenu((prev) => (prev === name ? null : name));

  const renderTabs = (isBottom: boolean) => (
    <>
      {TABS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          title={label}
          aria-label={label}
          aria-current={isActive(to) ? 'page' : undefined}
          className={tabClass(isActive(to), isBottom)}
        >
          <Icon className="w-6 h-6" />
        </Link>
      ))}
      <div data-menu className={isBottom ? 'flex-1 flex' : 'relative h-full flex'}>
        <button
          onClick={() => toggle('categories')}
          title="Categories"
          aria-label="Categories"
          aria-expanded={menu === 'categories'}
          className={tabClass(Boolean(activeCategory) || menu === 'categories', isBottom)}
        >
          <LayoutGrid className="w-6 h-6" />
        </button>
        {menu === 'categories' && (
          <div
            className={`absolute rounded-xl border border-gray-800 bg-gray-900 p-2 shadow-2xl ${
              isBottom ? 'bottom-full inset-x-2 mb-2' : 'top-full left-1/2 -translate-x-1/2 mt-1 w-64'
            }`}
          >
            {categories.map((category) => (
              <Link
                key={category.slug}
                to={`/?category=${category.slug}`}
                onClick={() => setMenu(null)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white hover:bg-gray-800 ${
                  activeCategory === category.slug ? 'bg-gray-800' : ''
                }`}
              >
                <span className="text-lg">{category.emoji}</span>
                {category.name}
              </Link>
            ))}
            {categories.length === 0 && (
              <p className="py-3 text-center text-sm text-gray-500">No categories found</p>
            )}
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      <nav aria-label="Main" className="sticky top-0 z-50 h-16 border-b border-gray-800 bg-gray-900">
        <div className="grid h-full grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-4">
          {/* Left: logo + search */}
          <div className="flex min-w-0 items-center gap-2">
            <Link to="/" aria-label="Ideary home" className="flex flex-shrink-0 items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-800">
                <img src="/assets/logo.png" alt="" className="h-7 w-7 object-contain" />
              </span>
              <span className={`text-xl font-bold tracking-tight text-white ${user ? 'md:hidden' : ''}`}>Ideary</span>
            </Link>
            {user && (
              <div className="hidden w-60 lg:block">
                <SearchBox />
              </div>
            )}
          </div>

          {/* Center: icons */}
          <div className="hidden h-full items-center gap-1 md:flex">{renderTabs(false)}</div>

          {/* Right */}
          <div className="flex items-center justify-end gap-2">
            {user ? (
              <>
                <button onClick={() => setMenu('search')} aria-label="Search" title="Search" className={`${CIRCLE} lg:hidden`}>
                  <Search className="w-5 h-5" />
                </button>
                <CircleLink to="/messages" label="Messages" icon={MessageCircle} count={messageCount} isActive={isActive('/messages')} />
                <CircleLink to="/notifications" label="Notifications" icon={Bell} count={notificationCount} isActive={isActive('/notifications')} />

                <div data-menu className="relative">
                  <button
                    onClick={() => toggle('user')}
                    aria-label="Account menu"
                    aria-expanded={menu === 'user'}
                    title={user.username}
                    className="relative block rounded-full hover:opacity-90"
                  >
                    <Avatar username={user.username} avatar={user.avatar} />
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-gray-700 text-white ring-2 ring-gray-900">
                      <ChevronDown className="w-3 h-3" />
                    </span>
                  </button>
                  {menu === 'user' && (
                    <div className="absolute right-0 top-full mt-2 w-72 rounded-xl border border-gray-800 bg-gray-900 p-2 shadow-2xl">
                      <Link to={profilePath} onClick={() => setMenu(null)} className="flex items-center gap-3 rounded-lg p-2 hover:bg-gray-800">
                        <span className="relative">
                          <Avatar username={user.username} avatar={user.avatar} />
                          <UserStatusDot userId={user.id} className="absolute bottom-0 right-0 ring-2 ring-gray-900" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-white">{user.username}</span>
                          <span className="block text-xs text-gray-400">See your profile</span>
                        </span>
                      </Link>
                      <hr className="my-2 border-gray-800" />
                      <Link to="/settings" onClick={() => setMenu(null)} className={MENU_ITEM}>
                        <span className={MENU_ICON}><Settings className="w-5 h-5" /></span>
                        Settings
                      </Link>
                      <button
                        onClick={() => {
                          setMenu(null);
                          onLogout();
                        }}
                        className={MENU_ITEM}
                      >
                        <span className={MENU_ICON}><LogOut className="w-5 h-5" /></span>
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button onClick={onLoginClick} className="rounded-full bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-500">
                Login
              </button>
            )}
          </div>
        </div>

        {/* Choti screen par search poori bar par khulta hai */}
        {user && menu === 'search' && (
          <div data-menu className="absolute inset-0 flex items-center gap-2 bg-gray-900 px-3 lg:hidden">
            <button onClick={() => setMenu(null)} aria-label="Close search" className={CIRCLE}>
              <ArrowLeft className="w-5 h-5" />
            </button>
            <SearchBox autoFocus onClose={() => setMenu(null)} />
          </div>
        )}
      </nav>

      {/* Mobile: neeche wali bar. Chat mein likhne ki jagah ke liye chhup jati hai */}
      {pathname !== '/messages' && (
        <nav
          aria-label="Tabs"
          className="fixed inset-x-0 bottom-0 z-40 flex h-14 border-t border-gray-800 bg-gray-900 md:hidden"
        >
          {renderTabs(true)}
          {user && (
            <Link
              to={profilePath}
              aria-label="Profile"
              aria-current={isActive(profilePath) ? 'page' : undefined}
              className={tabClass(isActive(profilePath), true)}
            >
              <Avatar
                username={user.username}
                avatar={user.avatar}
                className={`w-7 h-7 text-xs ${isActive(profilePath) ? 'ring-2 ring-blue-500' : ''}`}
              />
            </Link>
          )}
        </nav>
      )}
    </>
  );
};

// ─── Styles aur chote hisse ───────────────────────────────
const CIRCLE =
  'relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-800 text-gray-200 hover:bg-gray-700';
const MENU_ITEM =
  'flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm font-medium text-white hover:bg-gray-800';
const MENU_ICON = 'flex h-9 w-9 items-center justify-center rounded-full bg-gray-800';

// Chuna hua tab neela, aur us ke sath lakeer (upar wali bar mein neeche, neeche wali mein upar)
const tabClass = (isActive: boolean, isBottom: boolean) =>
  [
    'flex h-full items-center justify-center',
    isBottom ? 'flex-1 border-t-2' : 'w-16 lg:w-24 border-b-[3px] border-t-[3px] border-t-transparent',
    isActive
      ? `text-blue-500 ${isBottom ? 'border-t-blue-500' : 'border-b-blue-500'}`
      : `text-gray-400 hover:text-white hover:bg-gray-800/60 ${isBottom ? 'border-t-transparent' : 'border-b-transparent'}`,
  ].join(' ');

const CircleLink = ({ to, label, icon: Icon, count, isActive }: {
  to: string; label: string; icon: LucideIcon; count: number; isActive: boolean;
}) => (
  <Link
    to={to}
    title={label}
    aria-label={count > 0 ? `${label}, ${count} unread` : label}
    aria-current={isActive ? 'page' : undefined}
    className={`${CIRCLE} ${isActive ? '!bg-blue-500/20 !text-blue-400' : ''}`}
  >
    <Icon className="w-5 h-5" />
    {count > 0 && (
      <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
        {count > 99 ? '99+' : count}
      </span>
    )}
  </Link>
);
