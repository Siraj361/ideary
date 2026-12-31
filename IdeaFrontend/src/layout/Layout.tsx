import { useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { AuthState } from '../types/index';

interface LayoutProps {
  children: React.ReactNode;
  auth: AuthState;
  onLogout: () => void;
  onLoginClick: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, auth, onLogout, onLoginClick }) => {
  // Mobile par neeche wali bar content ko na dhanke. Messages par wo bar nahi hoti
  const hasBottomBar = useLocation().pathname !== '/messages';

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar auth={auth} onLogout={onLogout} onLoginClick={onLoginClick} />
      <main className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pb-8 ${hasBottomBar ? 'pb-24' : 'pb-8'}`}>
        {children}
      </main>
    </div>
  );
};
