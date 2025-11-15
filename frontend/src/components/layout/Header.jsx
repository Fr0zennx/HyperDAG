import { Link, useLocation } from 'react-router-dom';
import { ConnectButton } from '@rainbow-me/rainbowkit';

const Header = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard' },
    { path: '/lend', label: 'Lend' },
    { path: '/borrow', label: 'Borrow' },
    { path: '/liquidate', label: 'Liquidate' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="bg-card border-b border-primary/20 sticky top-0 z-50 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded flex items-center justify-center">
              <span className="text-background font-bold">H</span>
            </div>
            <span className="font-pixel text-sm text-primary hidden md:inline">
              HyperDAG
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  text-sm font-medium transition-colors
                  ${
                    isActive(item.path)
                      ? 'text-primary'
                      : 'text-gray-400 hover:text-primary'
                  }
                `}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Connect Wallet */}
          <ConnectButton />
        </div>

        {/* Mobile Navigation */}
        <nav className="md:hidden flex items-center gap-4 mt-4 overflow-x-auto">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`
                text-sm font-medium whitespace-nowrap px-3 py-1 rounded
                ${
                  isActive(item.path)
                    ? 'bg-primary text-background'
                    : 'text-gray-400 hover:text-primary'
                }
              `}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
};

export default Header;



