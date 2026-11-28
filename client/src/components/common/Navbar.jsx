import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  Search,
  Bot,
  FileText,
  Bookmark,
  User,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Globe,
  HelpCircle,
  Clock,
} from 'lucide-react';

export const Navbar = ({ onOpenLanguageModal }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setUserDropdownOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${isActive
      ? 'bg-blue-50 text-blue-900 font-semibold border-b-2 border-blue-700'
      : 'text-slate-700 hover:text-blue-800 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="tricolor-bar" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Gov Identity */}
          <Link to="/" className="flex items-center gap-3 group">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-blue-950">
                  {t('brandName')}
                </span>
                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-amber-500/15 text-amber-800 border border-amber-500/30 rounded">
                  AI + RAG
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium line-clamp-1 hidden sm:block">
                {t('tagline')}
              </p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/schemes" className={navLinkClass}>
              <Search className="w-4 h-4 text-slate-400" />
              {t('schemes')}
            </NavLink>
            <NavLink
              to="/ai-assistant"
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${isActive
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-amber-500/15 text-amber-900 hover:bg-amber-500/25 border border-amber-500/40'
                }`
              }
            >
              <Bot className="w-4 h-4 text-amber-600 animate-pulse" />
              {t('aiAssistant')}
            </NavLink>
            <NavLink to="/deadlines" className={navLinkClass}>
              <Clock className="w-4 h-4 text-slate-400" />
              {t('deadlines')}
            </NavLink>
            <NavLink to="/help" className={navLinkClass}>
              <HelpCircle className="w-4 h-4 text-slate-400" />
              {t('help')}
            </NavLink>
          </nav>

          {/* Right Actions (Auth / Profile) */}
          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all text-left"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-900 text-white font-bold text-sm flex items-center justify-center shadow-inner">
                    {user?.fullName?.charAt(0) || 'U'}
                  </div>
                  <div className="hidden lg:block">
                    <p className="text-xs font-bold text-slate-800 line-clamp-1">
                      {user?.fullName || 'Citizen User'}
                    </p>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-semibold">
                      {user?.role === 'admin' ? 'Admin Portal' : user?.profile?.occupation || 'Citizen'}
                    </span>
                  </div>
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs text-slate-500">Signed in as</p>
                      <p className="text-sm font-bold text-slate-800 truncate">{user?.email}</p>
                    </div>

                    <Link
                      to="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                    >
                      <ShieldCheck className="w-4 h-4 text-blue-700" />
                      {t('dashboard')}
                    </Link>

                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                    >
                      <User className="w-4 h-4 text-slate-500" />
                      {t('profile')}
                    </Link>

                    <Link
                      to="/documents"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                    >
                      <FileText className="w-4 h-4 text-slate-500" />
                      {t('documents')}
                    </Link>

                    <Link
                      to="/saved"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                    >
                      <Bookmark className="w-4 h-4 text-slate-500" />
                      {t('saved')}
                    </Link>

                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-700 font-semibold hover:bg-purple-50"
                      >
                        <ShieldCheck className="w-4 h-4 text-purple-700" />
                        {t('admin')}
                      </Link>
                    )}

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-left font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-blue-900 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-lg shadow-sm transition-all"
                >
                  {t('register')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={onOpenLanguageModal}
              className="p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              title="Change Language"
            >
              <Globe className="w-5 h-5 text-amber-600" />
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-6 space-y-2 animate-in slide-in-from-top duration-200 shadow-lg">
          <NavLink
            to="/schemes"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50"
          >
            {t('schemes')}
          </NavLink>
          <NavLink
            to="/ai-assistant"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-bold text-amber-900 bg-amber-50 border border-amber-200"
          >
            🤖 {t('aiAssistant')}
          </NavLink>
          <NavLink
            to="/deadlines"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50"
          >
            {t('deadlines')}
          </NavLink>
          <NavLink
            to="/help"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50"
          >
            {t('help')}
          </NavLink>

          <div className="border-t border-slate-100 pt-3">
            {isAuthenticated ? (
              <div className="space-y-1">
                <div className="px-3 py-2 bg-blue-50 rounded-lg text-xs font-semibold text-blue-900">
                  Signed in: {user?.fullName} ({user?.email})
                </div>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-slate-800 font-medium"
                >
                  {t('dashboard')}
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-slate-800 font-medium"
                >
                  {t('profile')}
                </Link>
                <Link
                  to="/documents"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-slate-800 font-medium"
                >
                  {t('documents')}
                </Link>
                <Link
                  to="/saved"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 text-slate-800 font-medium"
                >
                  {t('saved')}
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 text-purple-700 font-bold"
                  >
                    {t('admin')}
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 text-red-600 font-semibold"
                >
                  {t('logout')}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-lg border border-slate-300 font-semibold text-slate-800"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-lg bg-blue-900 text-white font-semibold shadow-sm"
                >
                  {t('register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
