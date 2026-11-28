import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { eligibilityApi, savedApi, documentApi, deadlineApi } from '../services/api';
import { SchemeCard } from '../components/schemes/SchemeCard';
import { EligibilityResultModal } from '../components/schemes/EligibilityResultModal';
import { DigiLockerCard } from '../components/digilocker/DigiLockerCard';
import {
  Sparkles,
  Bot,
  Search,
  CheckCircle2,
  Bookmark,
  FileText,
  Clock,
  ArrowRight,
  User,
  Layers,
  UploadCloud,
  ChevronRight,
} from 'lucide-react';

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [aiQuery, setAiQuery] = useState('');
  const [recommendedSchemes, setRecommendedSchemes] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [documentCount, setDocumentCount] = useState(0);
  const [deadlineAlerts, setDeadlineAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedResult, setSelectedResult] = useState(null);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);

  // Check callback notifications from DigiLocker OAuth
  const digilockerSuccess = searchParams.get('digilocker') === 'success';
  const digilockerError = searchParams.get('digilocker_error');

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Run eligibility verification against user profile
      const userProfile = user?.profile || {
        occupation: 'Farmer',
        state: 'Telangana',
        annualIncome: 90000,
        landAcres: 2.0,
        category: 'OBC',
      };

      const eligRes = await eligibilityApi.checkEligibility({ profile: userProfile });
      if (eligRes.data.success && Array.isArray(eligRes.data.results)) {
        // Sort by eligible and potentially eligible
        const sorted = eligRes.data.results.sort((a, b) => {
          if (a.evaluation.status === 'Eligible' && b.evaluation.status !== 'Eligible') return -1;
          if (b.evaluation.status === 'Eligible' && a.evaluation.status !== 'Eligible') return 1;
          return b.evaluation.confidenceScore - a.evaluation.confidenceScore;
        });
        setRecommendedSchemes(sorted);
      }

      // 2. Fetch saved schemes count
      try {
        const savedRes = await savedApi.getSaved();
        if (savedRes.data.success) {
          setSavedCount(savedRes.data.count || 0);
        }
      } catch (e) {}

      // 3. Fetch documents count
      try {
        const docRes = await documentApi.getDocuments();
        if (docRes.data.success) {
          setDocumentCount(docRes.data.count || 0);
        }
      } catch (e) {}

      // 4. Fetch deadlines
      try {
        const deadRes = await deadlineApi.getDeadlines();
        if (deadRes.data.success) {
          setDeadlineAlerts(deadRes.data.data.upcomingAlerts || []);
        }
      } catch (e) {}
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    navigate(`/ai-assistant?q=${encodeURIComponent(aiQuery.trim())}`);
  };

  const eligibleCount = recommendedSchemes.filter((s) => s.evaluation.status === 'Eligible').length;
  const potentialCount = recommendedSchemes.filter((s) => s.evaluation.status === 'Potentially Eligible').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. WELCOME HEADER */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-blue-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="tricolor-bar absolute top-0 left-0 right-0" />
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold">
                Citizen Portal
              </span>
              <span className="text-xs text-slate-400">
                Profile Complete: {user?.profile?.completionPercentage || 85}%
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
              Hello, {user?.fullName || 'Citizen Beneficiary'} 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Let AI help you find government schemes you may be eligible for based on your verified profile attributes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/profile"
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5" />
              <span>Update Profile</span>
            </Link>
            <Link
              to="/documents"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload Documents</span>
            </Link>
          </div>
        </div>

        {/* AI Prompt Search Box inside banner */}
        <form onSubmit={handleSearchSubmit} className="mt-6 pt-6 border-t border-white/10">
          <div className="bg-white rounded-xl p-1.5 flex items-center gap-2 shadow-md">
            <div className="flex items-center gap-2 px-3 py-1 flex-1">
              <Bot className="w-5 h-5 text-blue-900 shrink-0 animate-pulse" />
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="What government scheme are you looking for? (e.g. crop loan subsidy, girl child savings, college fee grant)"
                className="w-full text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none bg-transparent"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs transition-colors shrink-0 flex items-center gap-1"
            >
              <span>Ask AI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>

      {/* 2. DIGILOCKER OAUTH NOTIFICATION BANNERS */}
      {digilockerSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 flex items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                Official DigiLocker Verification Successful!
              </h4>
              <p className="text-xs text-emerald-800 mt-0.5">
                Your DigiLocker account is successfully connected. Verified documents and demographic variables (Income, Caste, Domicile, Age) have been synchronized with your profile and GovtSchemeEligibility's Welfare Scheme Eligibility Engine.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              searchParams.delete('digilocker');
              setSearchParams(searchParams);
            }}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {digilockerError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-950 flex items-start justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
              !
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-red-900">
                DigiLocker Verification Alert
              </h4>
              <p className="text-xs text-red-800 mt-0.5">
                {decodeURIComponent(digilockerError)}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              searchParams.delete('digilocker_error');
              setSearchParams(searchParams);
            }}
            className="text-red-700 hover:text-red-900 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. URGENT DEADLINE BANNER (IF ANY) */}
      {deadlineAlerts.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-amber-950 shadow-xs">
          <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Upcoming Application Deadlines Approaching:
            </h4>
            <div className="mt-1 space-y-1">
              {deadlineAlerts.slice(0, 2).map((alert, idx) => (
                <p key={idx} className="text-xs font-medium text-amber-900">
                  • <strong>{alert.schemeName}</strong>: {alert.daysRemaining} days remaining ({alert.message})
                </p>
              ))}
            </div>
          </div>
          <Link
            to="/deadlines"
            className="text-xs font-bold text-amber-900 hover:underline shrink-0 hidden sm:inline"
          >
            View All Deadlines →
          </Link>
        </div>
      )}

      {/* 3. 4 KEY METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="gov-card p-5 space-y-1 border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Eligible Schemes</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {eligibleCount}
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold">
            100% Criteria Matched
          </p>
        </div>

        <div className="gov-card p-5 space-y-1 border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Potentially Eligible</span>
            <Sparkles className="w-5 h-5 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {potentialCount}
          </p>
          <p className="text-[11px] text-amber-700 font-semibold">
            Requires Document Upload
          </p>
        </div>

        <div className="gov-card p-5 space-y-1 border-l-4 border-l-blue-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Saved Schemes</span>
            <Bookmark className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {savedCount}
          </p>
          <Link to="/saved" className="text-[11px] text-blue-700 font-semibold hover:underline block">
            Track Applications →
          </Link>
        </div>

        <div className="gov-card p-5 space-y-1 border-l-4 border-l-purple-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Verified Documents</span>
            <FileText className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {documentCount}
          </p>
          <Link to="/documents" className="text-[11px] text-purple-700 font-semibold hover:underline block">
            Open Document Locker →
          </Link>
        </div>
      </div>

      {/* 4. QUICK ACTION CHIPS */}
      <div className="flex flex-wrap items-center gap-2.5 pb-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2">
          Quick Actions:
        </span>
        <Link
          to="/ai-assistant"
          className="px-3.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-900 text-xs font-bold flex items-center gap-1.5 transition-colors"
        >
          <Bot className="w-3.5 h-3.5" />
          <span>Ask AI Assistant</span>
        </Link>
        <Link
          to="/schemes"
          className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Search className="w-3.5 h-3.5 text-slate-500" />
          <span>Search All Schemes</span>
        </Link>
        <Link
          to="/documents"
          className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <FileText className="w-3.5 h-3.5 text-slate-500" />
          <span>Upload Supporting Docs</span>
        </Link>
        <Link
          to="/guidance"
          className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Layers className="w-3.5 h-3.5 text-slate-500" />
          <span>Application Guidance</span>
        </Link>
      </div>

      {/* 5. OFFICIAL DIGILOCKER VERIFICATION SECTION */}
      <DigiLockerCard onEligibilityUpdate={fetchDashboardData} />

      {/* 6. RECOMMENDED SCHEMES FOR CURRENT CITIZEN PROFILE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Schemes You May Be Eligible For
            </h2>
            <p className="text-xs text-slate-500">
              Personalized matches calculated for your profile ({user?.profile?.occupation || 'Farmer'}, {user?.profile?.state || 'Telangana'}, Income: ₹{(user?.profile?.annualIncome || 90000).toLocaleString('en-IN')})
            </p>
          </div>
          <Link
            to="/schemes"
            className="text-xs font-bold text-blue-900 hover:underline flex items-center gap-1"
          >
            <span>Explore Catalog</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            AI is analyzing your eligibility rules across official schemes...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendedSchemes.map((item) => (
              <SchemeCard
                key={item.scheme.schemeId}
                scheme={item.scheme}
                evaluationStatus={item.evaluation.status}
                confidenceScore={item.evaluation.confidenceScore}
                onCheckEligibility={() => {
                  setSelectedResult(item);
                  setIsResultModalOpen(true);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Eligibility Breakdown Modal */}
      <EligibilityResultModal
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        result={selectedResult}
      />
    </div>
  );
};
