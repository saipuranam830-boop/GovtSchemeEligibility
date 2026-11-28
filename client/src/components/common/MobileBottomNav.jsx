import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Search, Bot, Bookmark, User } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const MobileBottomNav = () => {
  const { t } = useLanguage();

  const tabClass = ({ isActive }) =>
    `flex flex-col items-center justify-center py-2 px-3 text-[11px] font-medium transition-colors ${
      isActive ? 'text-blue-900 font-bold' : 'text-slate-500 hover:text-slate-800'
    }`;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg flex items-center justify-around px-2">
      <NavLink to="/dashboard" className={tabClass}>
        <LayoutDashboard className="w-5 h-5 mb-0.5" />
        <span>{t('dashboard')}</span>
      </NavLink>

      <NavLink to="/schemes" className={tabClass}>
        <Search className="w-5 h-5 mb-0.5" />
        <span>{t('schemes')}</span>
      </NavLink>

      {/* Center AI Bubble */}
      <NavLink
        to="/ai-assistant"
        className="flex flex-col items-center justify-center -mt-5"
      >
        <div className="w-12 h-12 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg ring-4 ring-white">
          <Bot className="w-6 h-6 animate-bounce" />
        </div>
        <span className="text-[10px] font-bold text-amber-900 mt-1">AI Assist</span>
      </NavLink>

      <NavLink to="/saved" className={tabClass}>
        <Bookmark className="w-5 h-5 mb-0.5" />
        <span>{t('saved')}</span>
      </NavLink>

      <NavLink to="/profile" className={tabClass}>
        <User className="w-5 h-5 mb-0.5" />
        <span>{t('profile')}</span>
      </NavLink>
    </nav>
  );
};
