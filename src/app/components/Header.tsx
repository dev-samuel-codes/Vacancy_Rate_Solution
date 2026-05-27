import { NavLink, useNavigate } from 'react-router';
import { Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { useAuth } from './AuthProvider';

const navItems = [
  { name: '홈', to: '/' },
  { name: '지도', to: '/map' },
  { name: '공실 상가 검색', to: '/search' },
  { name: '추후 공실 상가 예측', to: '/prediction' },
  { name: '나의 창업 도움받기', to: '/startup' },
  { name: '정책 시뮬레이션', to: '/simulation' },
];

export function Header() {
  const { isLoggedIn, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAuthAction = () => {
    if (isLoggedIn) {
      logout();
      navigate('/');
    } else {
      navigate('/login');
    }
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-4 py-2.5 text-base rounded-lg transition-colors whitespace-nowrap ${
      isActive
        ? 'text-primary bg-primary/10'
        : 'text-foreground hover:text-primary hover:bg-secondary/50'
    }`;

  return (
    <header
      className={`fixed top-0 w-full z-50 transition-all duration-200 ${
        isScrolled
          ? 'bg-white/95 dark:bg-black/95 backdrop-blur-md shadow-sm border-b border-border/50'
          : 'bg-background/90 backdrop-blur-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={linkClass}
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* Login/Logout button */}
          <div className="hidden lg:flex">
            <Button
              size="sm"
              className="px-5 h-10 text-sm"
              onClick={handleAuthAction}
              variant={isLoggedIn ? "outline" : "default"}
            >
              {isLoggedIn ? '로그아웃' : '로그인/회원가입'}
            </Button>
          </div>

          {/* Mobile: brand + toggle */}
          <div className="lg:hidden flex items-center justify-between w-full">
            <NavLink to="/" className="text-base font-bold text-foreground">
              동네채움
            </NavLink>
            <Button
              variant="ghost"
              size="sm"
              className="w-9 h-9 p-0"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="lg:hidden pb-3">
            <div className="bg-card rounded-xl p-3 mt-2 border border-border/50 shadow-sm space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setIsMenuOpen(false)}
                  className={linkClass}
                  style={{ display: 'block' }}
                >
                  {item.name}
                </NavLink>
              ))}
              <div className="pt-2 border-t border-border/30 mt-2">
                <Button
                  size="sm"
                  className="w-full text-sm"
                  onClick={() => { handleAuthAction(); setIsMenuOpen(false); }}
                  variant={isLoggedIn ? "outline" : "default"}
                >
                  {isLoggedIn ? '로그아웃' : '로그인/회원가입'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
