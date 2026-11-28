import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { schemeApi, eligibilityApi, savedApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Award,
  FileCheck,
  ExternalLink,
  Bookmark,
  Clock,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

export const SchemeDetailsPage = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();

  const [scheme, setScheme] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const res = await schemeApi.getSchemeById(id);
        if (res.data.success) {
          const schemeData = res.data.data;
          setScheme(schemeData);

          // Evaluate with logged-in user profile or fallback
          const activeProfile = user?.profile || {
            occupation: 'Farmer',
            state: 'Telangana',
            annualIncome: 90000,
            landAcres: 2.0,
            category: 'OBC',
          };

          try {
            const eligRes = await eligibilityApi.checkEligibility({
              schemeId: schemeData.schemeId,
              profile: activeProfile,
            });
            if (eligRes.data.success) {
              setEvaluation(eligRes.data.results);
            }
          } catch (e) {}

          // Check if saved
          if (isAuthenticated) {
            try {
              const savedRes = await savedApi.getSaved();
              if (savedRes.data.success) {
                const found = savedRes.data.data.some((s) => s.schemeId === schemeData.schemeId);
                setIsSaved(found);
              }
            } catch (e) {}
          }
        }
      } catch (err) {
        console.error('Error fetching scheme details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id, user, isAuthenticated]);

  const handleSaveToggle = async () => {
    if (!isAuthenticated) {
      alert('Please login to bookmark schemes.');
      return;
    }
    setSaving(true);
    try {
      if (isSaved) {
        await savedApi.removeSaved(scheme.schemeId);
        setIsSaved(false);
      } else {
        await savedApi.saveScheme(scheme.schemeId, { applicationStatus: 'Not Started' });
        setIsSaved(true);
      }
    } catch (err) {
      console.error('Save error:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-slate-500 text-sm">
        Loading official scheme dossier...
      </div>
    );
  }

  if (!scheme) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Scheme Not Found</h2>
        <p className="text-xs text-slate-500">The requested welfare scheme could not be located.</p>
        <Link to="/schemes" className="px-4 py-2 bg-blue-900 text-white text-xs font-semibold rounded-lg inline-block">
          ← Back to Schemes Catalog
        </Link>
      </div>
    );
  }

  const evalData = evaluation?.evaluation || evaluation;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button */}
      <div>
        <Link
          to="/schemes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Schemes Catalog</span>
        </Link>
      </div>

      {/* Header Card */}
      <div className="gov-card p-6 sm:p-8 bg-white border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="tricolor-bar absolute top-0 left-0 right-0" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="gov-badge bg-blue-100 text-blue-900 border border-blue-200 font-bold">
                {scheme.government === 'Central' ? '🇮🇳 Central Govt' : `🏛️ ${scheme.state}`}
              </span>
              <span className="gov-badge bg-slate-100 text-slate-800 border border-slate-200 font-bold">
                {scheme.category}
              </span>
              <span className="gov-badge bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                Status: {scheme.status}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {scheme.schemeName}
            </h1>

            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-4">
              <span>Source: <strong>{scheme.sourceName}</strong></span>
              <span>Last Verified: <strong>{scheme.lastUpdated}</strong></span>
              {scheme.deadline && (
                <span className="text-red-700 font-semibold flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Deadline: {scheme.deadline}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleSaveToggle}
              disabled={saving}
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                isSaved
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-600' : ''}`} />
              <span>{isSaved ? 'Saved Scheme' : 'Save Scheme'}</span>
            </button>

            {scheme.applicationUrl && (
              <a
                href={scheme.applicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
              >
                <span>Apply on Official Portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* AI Personalized Eligibility Callout */}
      {evalData && (
        <div className="gov-card p-6 border-2 border-blue-600/30 bg-gradient-to-r from-blue-50/70 via-white to-slate-50 space-y-4 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-bold text-blue-950">
                AI Eligibility Assessment for Your Profile
              </h3>
            </div>
            <span
              className={`gov-badge text-xs font-extrabold ${
                evalData.status === 'Eligible'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : evalData.status === 'Potentially Eligible'
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-red-100 text-red-800 border-red-300'
              }`}
            >
              Status: {evalData.status} ({evalData.confidenceScore}% match)
            </span>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed font-medium">
            {evalData.explanation}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {/* Matched */}
            {evalData.matchedCriteria && evalData.matchedCriteria.length > 0 && (
              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
                <span className="font-bold text-emerald-900 block">Matched Criteria (✓):</span>
                <ul className="space-y-1 text-emerald-800 text-[11px]">
                  {evalData.matchedCriteria.map((m, idx) => (
                    <li key={idx}>• {m.criterion}: {m.detail}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Unmatched / Missing */}
            <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs space-y-1">
              <span className="font-bold text-amber-900 block">Action Items / Documents:</span>
              <ul className="space-y-1 text-amber-800 text-[11px]">
                {evalData.missingInfo && evalData.missingInfo.length > 0 ? (
                  evalData.missingInfo.map((mi, idx) => (
                    <li key={idx}>• Missing: {mi.detail}</li>
                  ))
                ) : (
                  <li>• Ensure verified documents (Aadhaar, Income) are ready for upload.</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Grid: Overview & Benefits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main 2-Cols: Overview, Eligibility, Steps */}
        <div className="md:col-span-2 space-y-6">
          {/* Overview */}
          <div className="gov-card p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Scheme Overview
            </h3>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {scheme.description}
            </p>
          </div>

          {/* Benefits */}
          <div className="gov-card p-6 space-y-3 bg-emerald-50/30 border border-emerald-200/60">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-base">
              <Award className="w-5 h-5 text-emerald-700" />
              <span>Scheme Benefits & Financial Assistance</span>
            </div>
            <div className="p-4 rounded-xl bg-white border border-emerald-200 text-xs sm:text-sm font-semibold text-emerald-950 whitespace-pre-line leading-relaxed">
              {scheme.benefits}
            </div>
          </div>

          {/* Who can apply? (Detailed Criteria) */}
          <div className="gov-card p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Who Can Apply? (Eligibility Rules)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Age Criteria</span>
                <span className="font-semibold text-slate-900 text-sm">
                  {scheme.eligibility.ageMin} to {scheme.eligibility.ageMax} Years
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Occupation</span>
                <span className="font-semibold text-slate-900 text-sm">
                  {scheme.eligibility.occupation}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Annual Income Ceiling</span>
                <span className="font-semibold text-slate-900 text-sm">
                  Up to ₹{scheme.eligibility.incomeLimit ? scheme.eligibility.incomeLimit.toLocaleString('en-IN') : 'No Limit'} / Year
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">Gender</span>
                <span className="font-semibold text-slate-900 text-sm">
                  {scheme.eligibility.gender}
                </span>
              </div>
            </div>

            {scheme.eligibility.landRequirement && scheme.eligibility.landRequirement !== 'None' && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                <strong>Land Holding Requirement:</strong> {scheme.eligibility.landRequirement}
              </div>
            )}
          </div>

          {/* Official Application Process */}
          {scheme.applicationProcess && scheme.applicationProcess.length > 0 && (
            <div className="gov-card p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
                Official Application Process
              </h3>

              <div className="space-y-3">
                {scheme.applicationProcess.map((stepText, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs">
                    <div className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex-1 text-slate-800 font-medium leading-relaxed">
                      {stepText}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar: Documents Checklist & Source Info */}
        <div className="space-y-6">
          {/* Required Documents Card */}
          <div className="gov-card p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <FileCheck className="w-4 h-4 text-blue-700" />
              Required Documents
            </h3>
            <ul className="space-y-2 text-xs">
              {scheme.documentsRequired?.map((doc, idx) => (
                <li
                  key={idx}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2 text-slate-800 font-medium"
                >
                  <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0"></span>
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/documents"
              className="w-full py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold text-center block transition-colors mt-3"
            >
              Verify Documents in Locker →
            </Link>
          </div>

          {/* Official Portal Metadata */}
          <div className="gov-card p-6 space-y-3 text-xs text-slate-600">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              Official Portal & Source
            </h3>

            <p>
              <strong>Department:</strong> {scheme.sourceName}
            </p>
            <p>
              <strong>Official Link:</strong>{' '}
              <a
                href={scheme.sourceUrl || scheme.applicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:underline break-all"
              >
                {scheme.sourceUrl || scheme.applicationUrl}
              </a>
            </p>
            <p>
              <strong>Scheme ID:</strong> {scheme.schemeId}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
