import { useState, useEffect } from 'react';
import { Volume2, VolumeX, Eye, Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const AccessibilityBar = ({ onOpenLanguageModal }) => {
  const { language } = useLanguage();
  const [fontScale, setFontScale] = useState(1);
  const [isHighContrast, setIsHighContrast] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', fontScale);
  }, [fontScale]);

  const toggleHighContrast = () => {
    setIsHighContrast(!isHighContrast);
    if (!isHighContrast) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
  };

  const handleFontZoom = (delta) => {
    setFontScale((prev) => {
      const next = Math.max(0.85, Math.min(1.3, prev + delta));
      return parseFloat(next.toFixed(2));
    });
  };

  const toggleSpeechReader = () => {
    if (!window.speechSynthesis) {
      alert('Speech synthesis not supported in your browser.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      const textToRead = document.querySelector('main')?.innerText || document.body.innerText;
      const utterance = new SpeechSynthesisUtterance(textToRead.slice(0, 500));
      if (language === 'te') utterance.lang = 'te-IN';
      else if (language === 'hi') utterance.lang = 'hi-IN';
      else utterance.lang = 'en-IN';

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  return (
    <div className="bg-slate-900 text-slate-200 text-xs py-1.5 px-4 border-b border-slate-800">
      <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-2">
        {/* Left: Gov Identity */}
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
          <span className="font-medium text-slate-300">
            Government of India / National Portal Knowledge Integrated
          </span>
        </div>

        {/* Right: Accessibility Controls */}
        <div className="flex items-center gap-3">
          {/* Text Size */}
          <div className="flex items-center bg-slate-800 rounded px-1.5 py-0.5 border border-slate-700">
            <span className="text-[10px] text-slate-400 mr-1.5 font-medium">Text Size:</span>
            <button
              onClick={() => handleFontZoom(-0.08)}
              title="Decrease Font Size"
              className="px-1.5 py-0.5 hover:text-amber-400 font-bold"
            >
              A-
            </button>
            <span className="text-slate-600">|</span>
            <button
              onClick={() => setFontScale(1)}
              title="Normal Font Size"
              className="px-1.5 py-0.5 hover:text-amber-400 font-bold"
            >
              A
            </button>
            <span className="text-slate-600">|</span>
            <button
              onClick={() => handleFontZoom(0.08)}
              title="Increase Font Size"
              className="px-1.5 py-0.5 hover:text-amber-400 font-bold"
            >
              A+
            </button>
          </div>

          {/* High Contrast */}
          <button
            onClick={toggleHighContrast}
            className={`flex items-center gap-1 px-2 py-0.5 rounded border transition-colors ${
              isHighContrast
                ? 'bg-amber-400 text-slate-950 font-bold border-amber-300'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
            title="High Contrast Mode"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Contrast</span>
          </button>

          {/* Screen Reader Voice Assist */}
          <button
            onClick={toggleSpeechReader}
            className={`flex items-center gap-1 px-2 py-0.5 rounded border transition-colors ${
              isSpeaking
                ? 'bg-emerald-500 text-white font-bold border-emerald-400'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
            title="Read Screen Aloud"
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5 animate-pulse" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isSpeaking ? 'Stop Voice' : 'Read Out'}</span>
          </button>

          {/* Language Switcher Button */}
          <button
            onClick={onOpenLanguageModal}
            className="flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 px-2.5 py-0.5 rounded font-medium transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>
              {language === 'en' ? 'English' : language === 'te' ? 'తెలుగు' : 'हिन्दी'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
