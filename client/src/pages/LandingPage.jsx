import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { schemeApi, eligibilityApi } from '../services/api';
import { SchemeCard } from '../components/schemes/SchemeCard';
import { EligibilityResultModal } from '../components/schemes/EligibilityResultModal';
import {
  Sparkles,
  Bot,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  FileText,
  Landmark,
  Languages,
  Compass,
} from 'lucide-react';

export const LandingPage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [heroPrompt, setHeroPrompt] = useState('');
  const [featuredSchemes, setFeaturedSchemes] = useState([]);
  const [loadingSchemes, setLoadingSchemes] = useState(true);

  // Quick estimator state
  const [estOccupation, setEstOccupation] = useState('Farmer');
  const [estState, setEstState] = useState('Telangana');
  const [estIncome, setEstIncome] = useState('90000');
  const estAge = '42';
  const [evaluatingQuick, setEvaluatingQuick] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await schemeApi.getSchemes({ sort: 'relevance' });
        if (res.data.success) {
          setFeaturedSchemes(res.data.data.slice(0, 6));
        }
      } catch (err) {
        console.error('Error loading featured schemes:', err);
      } finally {
        setLoadingSchemes(false);
      }
    };
    fetchFeatured();
  }, []);

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    if (!heroPrompt.trim()) return;
    navigate(`/ai-assistant?q=${encodeURIComponent(heroPrompt.trim())}`);
  };

  const handlePromptClick = (promptText) => {
    navigate(`/ai-assistant?q=${encodeURIComponent(promptText)}`);
  };

  const handleQuickEstimate = async (e) => {
    e.preventDefault();
    setEvaluatingQuick(true);
    try {
      const res = await eligibilityApi.checkEligibility({
        profile: {
          occupation: estOccupation,
          state: estState,
          annualIncome: parseInt(estIncome, 10),
          age: parseInt(estAge, 10),
          landAcres: estOccupation === 'Farmer' ? 2 : 0,
        },
      });

      if (res.data.success && res.data.results) {
        const top = Array.isArray(res.data.results) ? res.data.results[0] : res.data.results;
        setSelectedResult(top);
        setIsResultModalOpen(true);
      }
    } catch (err) {
      console.error('Quick estimate error:', err);
    } finally {
      setEvaluatingQuick(false);
    }
  };

  const categories = [
    { name: 'Farmer Welfare', icon: '🌾', count: '18+ Schemes' },
    { name: 'Student Scholarships', icon: '🎓', count: '24+ Schemes' },
    { name: 'Women Welfare', icon: '👩', count: '15+ Schemes' },
    { name: 'Senior Citizens', icon: '👴', count: '12+ Schemes' },
    { name: 'Healthcare Aid', icon: '🏥', count: '10+ Schemes' },
    { name: 'Housing & Urban', icon: '🏠', count: '8+ Schemes' },
    { name: 'Self-Employed / Loan', icon: '💼', count: '14+ Schemes' },
    { name: 'Social Security', icon: '🛡️', count: '16+ Schemes' },
  ];

  return (
    <div className="space-y-16 pb-12">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-950 via-slate-900 to-blue-950 text-white pt-12 pb-20 px-4 sm:px-6 lg:px-8">
        {/* Subtle Decorative Background Pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
          {/* Trust Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-900/60 border border-blue-700/80 text-xs font-semibold text-amber-300 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>🇮🇳 National Portal & State Welfare Scheme AI Assistant</span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight max-w-4xl mx-auto">
            {t('heroTitle')}
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t('heroSubtitle')}
          </p>

          {/* AI Search Box */}
          <div className="max-w-3xl mx-auto pt-4">
            <form
              onSubmit={handleHeroSubmit}
              className="bg-white/95 backdrop-blur-md p-2 sm:p-2.5 rounded-2xl shadow-2xl border-2 border-amber-500/40 flex flex-col sm:flex-row items-center gap-2"
            >
              <div className="flex items-center gap-3 px-3 py-2 w-full">
                <Bot className="w-6 h-6 text-blue-900 shrink-0 animate-pulse" />
                <input
                  type="text"
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder={t('aiSearchPlaceholder')}
                  className="w-full text-slate-900 placeholder:text-slate-400 text-sm sm:text-base focus:outline-none bg-transparent"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 shadow-md shrink-0"
              >
                <span>{t('checkEligibility')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick Example Prompt Chips */}
            <div className="pt-4 text-left">
              <p className="text-xs text-slate-400 font-medium mb-2 text-center sm:text-left">
                💡 Try asking in Telugu, Hindi or English:
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                {[
                  t('prompt1'),
                  t('prompt2'),
                  t('prompt3'),
                  t('prompt4'),
                ].map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePromptClick(prompt)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 text-left transition-all hover:border-amber-400/60"
                  >
                    "{prompt}"
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              to="/schemes"
              className="px-6 py-3 rounded-xl bg-blue-800/80 hover:bg-blue-800 text-white font-semibold text-sm border border-blue-700 transition-colors shadow-sm"
            >
              {t('exploreSchemes')}
            </Link>
            <Link
              to="/ai-assistant"
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors shadow-sm flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Talk to Scheme Assistant</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. CATEGORY QUICK DISCOVERY TILES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
            Citizen Demographics
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            Explore Schemes by Beneficiary Category
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories.map((cat, idx) => (
            <Link
              key={idx}
              to={`/schemes?category=${encodeURIComponent(cat.name)}`}
              className="p-4 rounded-xl bg-white border border-slate-200/90 hover:border-blue-500 hover:shadow-md transition-all text-center group flex flex-col items-center justify-center"
            >
              <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">
                {cat.icon}
              </span>
              <span className="text-xs font-bold text-slate-800 group-hover:text-blue-900 leading-tight">
                {cat.name}
              </span>
              <span className="text-[10px] text-slate-500 mt-1">{cat.count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. 3-STEP CITIZEN WORKFLOW & AGENTIC ARCHITECTURE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-blue-900 to-indigo-950 rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="tricolor-bar absolute top-0 left-0 right-0" />

          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/30">
              Agentic AI System Architecture
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-3">
              How GovtSchemeEligibility Works For You
            </h2>
            <p className="text-sm text-slate-300 mt-2">
              A continuous 3-step citizen verification journey powered by 6 autonomous agents and Retrieval-Augmented Generation.
            </p>
          </div>

          {/* 3 Core Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
            <div className="p-6 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm space-y-3">
              <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-lg flex items-center justify-center shadow-md">
                1
              </div>
              <h3 className="text-lg font-bold text-white">{t('step1Title')}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{t('step1Desc')}</p>
              <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Handled by Citizen Profile Agent</span>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-400 text-slate-950 font-extrabold text-lg flex items-center justify-center shadow-md">
                2
              </div>
              <h3 className="text-lg font-bold text-white">{t('step2Title')}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{t('step2Desc')}</p>
              <div className="text-[11px] font-semibold text-blue-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Eligibility Agent + RAG Official Data</span>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-lg flex items-center justify-center shadow-md">
                3
              </div>
              <h3 className="text-lg font-bold text-white">{t('step3Title')}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{t('step3Desc')}</p>
              <div className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Recommendation & Deadline Agent</span>
              </div>
            </div>
          </div>

          {/* Interactive Agent Flow Pipeline Diagram */}
          <div className="mt-10 pt-8 border-t border-white/15">
            <p className="text-xs font-bold text-slate-300 uppercase tracking-wider text-center mb-4">
              Autonomous Multi-Agent Coordination Pipeline
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1.5 rounded-lg bg-white/15 border border-white/20 text-white">
                👤 Citizen Query
              </span>
              <span className="text-amber-400 font-bold">→</span>
              <span className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30">
                🤖 Profile Agent
              </span>
              <span className="text-amber-400 font-bold">→</span>
              <span className="px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/30">
                📚 RAG Layer
              </span>
              <span className="text-amber-400 font-bold">→</span>
              <span className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                ⚖️ Eligibility Agent
              </span>
              <span className="text-amber-400 font-bold">→</span>
              <span className="px-3 py-1.5 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30">
                📑 Doc Verification Agent
              </span>
              <span className="text-amber-400 font-bold">→</span>
              <span className="px-3 py-1.5 rounded-lg bg-pink-500/20 text-pink-300 border border-pink-500/30">
                ⏰ Deadline Agent
              </span>
              <span className="text-amber-400 font-bold">→</span>
              <span className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold shadow-sm">
                🎯 Verified Scheme Guidance
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. QUICK ELIGIBILITY ESTIMATOR WIDGET */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="gov-card p-6 sm:p-8 border-2 border-blue-900/20 bg-gradient-to-br from-white via-blue-50/30 to-slate-50">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <span className="gov-badge bg-emerald-100 text-emerald-800 font-bold mb-2">
                Instant Check Widget
              </span>
              <h3 className="text-2xl font-bold text-slate-900">
                Check Your Eligibility in 10 Seconds
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Select your basic profile attributes below and our Eligibility Agent will instantly test against all active central and state welfare rules.
              </p>
            </div>

            <form onSubmit={handleQuickEstimate} className="w-full md:w-auto flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Occupation</label>
                <select
                  value={estOccupation}
                  onChange={(e) => setEstOccupation(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium"
                >
                  <option value="Farmer">Farmer / Agriculture</option>
                  <option value="Student">Student</option>
                  <option value="Self-Employed / Business">Business / Entrepreneur</option>
                  <option value="Street Vendor">Street Vendor</option>
                  <option value="Unorganised Worker">Labour / Driver / Artisan</option>
                  <option value="Retired / Senior">Senior Citizen</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">State</label>
                <select
                  value={estState}
                  onChange={(e) => setEstState(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium"
                >
                  <option value="Telangana">Telangana</option>
                  <option value="Andhra Pradesh">Andhra Pradesh</option>
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Bihar">Bihar</option>
                  <option value="Karnataka">Karnataka</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="All India">Other State (Pan-India)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Annual Income</label>
                <select
                  value={estIncome}
                  onChange={(e) => setEstIncome(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium"
                >
                  <option value="60000">≤ ₹60,000 / year (BPL)</option>
                  <option value="90000">₹90,000 / year</option>
                  <option value="150000">₹1,50,000 / year</option>
                  <option value="250000">₹2,50,000 / year</option>
                  <option value="500000">₹5,00,000 / year</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={evaluatingQuick}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-1.5"
                >
                  {evaluatingQuick ? 'Verifying...' : 'Evaluate Now'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 5. 6 WHY USE SCHEMESAATHI PILLARS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
            Core Pillars
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">
            {t('whyChooseUs')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl mx-auto">
            {t('whySubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="gov-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{t('feature1Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t('feature1Desc')}</p>
          </div>

          <div className="gov-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{t('feature2Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t('feature2Desc')}</p>
          </div>

          <div className="gov-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center font-bold">
              <Landmark className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{t('feature3Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t('feature3Desc')}</p>
          </div>

          <div className="gov-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center font-bold">
              <Languages className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{t('feature4Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t('feature4Desc')}</p>
          </div>

          <div className="gov-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-900 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{t('feature5Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t('feature5Desc')}</p>
          </div>

          <div className="gov-card p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-900 flex items-center justify-center font-bold">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{t('feature6Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{t('feature6Desc')}</p>
          </div>
        </div>
      </section>

      {/* 6. FEATURED WELFARE SCHEMES SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="gov-badge bg-emerald-100 text-emerald-800 font-bold mb-1">
              Active Official Schemes
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Popular Welfare Schemes
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Direct benefit transfers, subsidies, pensions, and educational aid schemes
            </p>
          </div>

          <Link
            to="/schemes"
            className="text-xs font-bold text-blue-900 hover:text-blue-700 flex items-center gap-1"
          >
            <span>View All Schemes ({featuredSchemes.length}+)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingSchemes ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            Loading official schemes database...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredSchemes.map((scheme) => (
              <SchemeCard
                key={scheme.schemeId}
                scheme={scheme}
                onCheckEligibility={async (s) => {
                  try {
                    const res = await eligibilityApi.checkEligibility({
                      schemeId: s.schemeId,
                      profile: { occupation: 'Farmer', state: 'Telangana', annualIncome: 90000 },
                    });
                    if (res.data.success) {
                      setSelectedResult(res.data.results);
                      setIsResultModalOpen(true);
                    }
                  } catch (err) {
                    navigate(`/schemes/${s.schemeId}`);
                  }
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Eligibility Modal */}
      <EligibilityResultModal
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        result={selectedResult}
      />
    </div>
  );
};
