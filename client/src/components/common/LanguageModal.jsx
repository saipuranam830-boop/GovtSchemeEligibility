import { useLanguage } from '../../context/LanguageContext';
import { Globe, Check, Sparkles } from 'lucide-react';

export const LanguageModal = ({ isOpen, onClose }) => {
  const { language, setLanguage, t } = useLanguage();

  if (!isOpen) return null;

  const languages = [
    {
      code: 'en',
      name: 'English',
      native: 'English',
      greeting: 'Find Government Schemes You Are Eligible For',
      badge: 'Default',
    },
    {
      code: 'te',
      name: 'Telugu',
      native: 'తెలుగు',
      greeting: 'మీరు అర్హత గల ప్రభుత్వ సంక్షేమ పథకాలను సులభంగా కనుగొనండి',
      badge: 'తెలంగాణ / ఆంధ్రప్రదేశ్',
    },
    {
      code: 'hi',
      name: 'Hindi',
      native: 'हिन्दी',
      greeting: 'उन सरकारी योजनाओं को खोजें जिनके आप पात्र हैं',
      badge: 'राष्ट्रीय भाषा',
    },
  ];

  const handleSelect = (code) => {
    setLanguage(code);
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full overflow-hidden">
        {/* Header with Tricolor accent */}
        <div className="tricolor-bar" />
        <div className="p-6 text-center border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-3 ring-8 ring-amber-500/5">
            <Globe className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('chooseLanguage')} / భాషను ఎంచుకోండి / भाषा चुनें
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t('selectLangSubtitle')}
          </p>
        </div>

        {/* Options */}
        <div className="p-6 space-y-3">
          {languages.map((item) => {
            const isSelected = language === item.code;
            return (
              <button
                key={item.code}
                onClick={() => handleSelect(item.code)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center justify-between group ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 shadow-sm'
                    : 'border-slate-200 dark:border-slate-750 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base ${
                      isSelected
                        ? 'bg-blue-700 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-slate-200'
                    }`}
                  >
                    {item.code.toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg">{item.native}</span>
                      <span className="text-xs text-slate-500 font-normal">({item.name})</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                      {item.greeting}
                    </p>
                  </div>
                </div>

                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                    isSelected
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'border-slate-300 dark:border-slate-700 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Instant multilingual switch
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors shadow-sm"
          >
            Continue / కొనసాగించండి / आगे बढ़ें
          </button>
        </div>
      </div>
    </div>
  );
};
