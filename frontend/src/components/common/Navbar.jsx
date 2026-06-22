import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bars3Icon, XMarkIcon, WalletIcon } from '@heroicons/react/24/outline';
import RdaLogo from './RdaLogo';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const dashboardLink =
    user?.role === 'driver'
      ? '/driver/dashboard'
      : user?.role === 'owner'
      ? '/owner/dashboard'
      : '/admin';

  return (
    <header style={{
      background: 'rgba(10, 0, 4, 0.75)',
      borderBottom: '1px solid rgba(255, 60, 80, 0.18)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      position: 'sticky', top: 0, zIndex: 40,
    }}>
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <RdaLogo iconSize={38} id="nav" showSubtitle={false} />
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            <NavLink to="/" end className={({ isActive }) => `text-sm font-medium transition-colors ${isActive ? 'text-red-400 font-semibold' : 'text-red-200/70 hover:text-red-300'}`}>Home</NavLink>
            <NavLink to="/drivers" className={({ isActive }) => `text-sm font-medium transition-colors ${isActive ? 'text-red-400 font-semibold' : 'text-red-200/70 hover:text-red-300'}`}>Find Drivers</NavLink>
            <NavLink to="/drivers" className={({ isActive }) => `text-sm font-medium transition-colors ${isActive ? 'text-red-400 font-semibold' : 'text-red-200/70 hover:text-red-300'}`}>Book a Driver</NavLink>
            <NavLink to="/backend-setup" className={({ isActive }) => `text-sm font-medium transition-colors ${isActive ? 'text-red-400 font-semibold' : 'text-red-200/70 hover:text-red-300'}`}>Backend Setup</NavLink>
            {user && <NavLink to={dashboardLink} className={({ isActive }) => `text-sm font-medium transition-colors ${isActive ? 'text-red-400 font-semibold' : 'text-red-200/70 hover:text-red-300'}`}>Dashboard</NavLink>}
            {user && (
              <NavLink to="/wallet" className={({ isActive }) => `flex items-center gap-1 text-sm font-medium transition-colors ${isActive ? 'text-red-400 font-semibold' : 'text-red-200/70 hover:text-red-300'}`}>
                <WalletIcon className="w-4 h-4" />
                Wallet
              </NavLink>
            )}
            {user?.role === 'admin' && <NavLink to="/admin" className={({ isActive }) => `text-sm font-medium transition-colors ${isActive ? 'text-red-400 font-semibold' : 'text-red-200/70 hover:text-red-300'}`}>Admin</NavLink>}
          </div>

          {/* Desktop auth buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3 bg-red-950/20 px-3 py-1.5 rounded-full border border-red-900/30">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover border border-red-500/30" />
                ) : (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm bg-red-900/30 text-red-300 border border-red-700/30">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-sm font-medium mr-2" style={{ color: 'rgba(255,230,235,0.95)' }}>{user.name}</span>
                <button onClick={handleLogout} className="btn-secondary text-xs px-3 py-1.5 rounded-full">
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm py-1.5 px-3">Login</Link>
                <Link to="/register" className="btn-primary text-sm py-1.5 px-3">Get Started</Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 rounded-lg"
            style={{ color: 'rgba(255,230,235,0.92)' }}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <XMarkIcon className="w-6 h-6" /> : <Bars3Icon className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="md:hidden py-3 space-y-1" style={{ borderTop: '1px solid rgba(255,60,80,0.15)' }}>
            <NavLink to="/" end className="block px-3 py-2 text-sm rounded-lg" style={{ color: 'rgba(255,230,235,0.92)' }} onClick={() => setMobileOpen(false)}>Home</NavLink>
            <NavLink to="/drivers" className="block px-3 py-2 text-sm rounded-lg" style={{ color: 'rgba(255,230,235,0.92)' }} onClick={() => setMobileOpen(false)}>Find Drivers</NavLink>
            <NavLink to="/drivers" className="block px-3 py-2 text-sm rounded-lg" style={{ color: 'rgba(255,230,235,0.92)' }} onClick={() => setMobileOpen(false)}>Book a Driver</NavLink>
            <NavLink to="/backend-setup" className="block px-3 py-2 text-sm rounded-lg" style={{ color: 'rgba(255,230,235,0.92)' }} onClick={() => setMobileOpen(false)}>Backend Setup</NavLink>
            {user && (
              <NavLink to={dashboardLink} className="block px-3 py-2 text-sm rounded-lg" style={{ color: 'rgba(255,230,235,0.92)' }} onClick={() => setMobileOpen(false)}>Dashboard</NavLink>
            )}
            {user && (
              <NavLink to="/wallet" className="block px-3 py-2 text-sm rounded-lg" style={{ color: 'rgba(255,230,235,0.92)' }} onClick={() => setMobileOpen(false)}>Wallet</NavLink>
            )}
            {user ? (
              <button onClick={() => { handleLogout(); setMobileOpen(false); }} className="block w-full text-left px-3 py-2 text-sm font-medium rounded-lg" style={{ color: '#ff4060' }}>
                Logout
              </button>
            ) : (
              <div className="flex gap-2 px-3 pt-2">
                <Link to="/login" className="btn-secondary flex-1 text-center text-sm py-1.5" onClick={() => setMobileOpen(false)}>Login</Link>
                <Link to="/register" className="btn-primary flex-1 text-center text-sm py-1.5" onClick={() => setMobileOpen(false)}>Sign Up</Link>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
