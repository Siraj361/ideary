import { Navbar } from '../components/Navbar';
import { AuthState } from '../types/index';

interface LayoutProps {
  children: React.ReactNode;
  auth: AuthState;
  onLogout: () => void;
  onLoginClick: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, auth, onLogout, onLoginClick }) => {
  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar auth={auth} onLogout={onLogout} onLoginClick={onLoginClick} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
};
