import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { savedApi } from '../../services/api';
import {
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  XCircle,
  Bookmark,
  ExternalLink,
  Clock,
  FileCheck,
  Award,
  ChevronRight,
  Calendar,
} from 'lucide-react';

export const SchemeCard = ({
  scheme,
  evaluationStatus,
  confidenceScore,
  onCheckEligibility,
  isSavedInitial = false,
  onSavedChange,
}) => {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [isSaved, setIsSaved] = useState(isSavedInitial);
  const [isSaving, setIsSaving] = useState(false);

  // Status mapping
  const isUpcoming = scheme.status === 'Upcoming' || scheme.status === 'UPCOMING';
  const isClosed = scheme.status === 'Closed' || scheme.status === 'CLOSED';
  const status = evaluationStatus || scheme.status || 'Active';

  const getStatusBadge = () => {
    if (isUpcoming) {
      return (
        <span className="gov-badge bg-indigo-100 text-indigo-900 border border-indigo-300 font-bold">
          <Calendar className="w-3.5 h-3.5 mr-1 text-indigo-700" />
          Upcoming Scheme
        </span>
      );
    }
    if (isClosed) {
      return (
        <span className="gov-badge bg-red-100 text-red-900 border border-red-300 font-bold">
          <XCircle className="w-3.5 h-3.5 mr-1 text-red-600" />
          Scheme Closed
        </span>
      );
    }
    if (status === 'Eligible') {
      return (
        <span className="gov-badge bg-emerald-100 text-emerald-800 border border-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
          {t('eligible')} {confidenceScore ? `(${confidenceScore}%)` : ''}
        </span>
      );
    }
    if (status === 'Potentially Eligible') {
      return (
        <span className="gov-badge bg-amber-100 text-amber-800 border border-amber-300">
          <AlertCircle className="w-3.5 h-3.5 mr-1 text-amber-600" />
          {t('potentiallyEligible')} {confidenceScore ? `(${confidenceScore}%)` : ''}
        </span>
      );
    }
    if (status === 'Not Eligible') {
      return (
        <span className="gov-badge bg-red-100 text-red-800 border border-red-300">
          <XCircle className="w-3.5 h-3.5 mr-1 text-red-600" />
          {t('notEligible')}
        </span>
      );
    }
    if (!evaluationStatus) {
      return (
        <span className="gov-badge bg-emerald-50 text-emerald-800 border border-emerald-300 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
          Active Scheme
        </span>
      );
    }
    return (
      <span className="gov-badge bg-blue-100 text-blue-800 border border-blue-300">
        <HelpCircle className="w-3.5 h-3.5 mr-1 text-blue-600" />
        {t('moreInfoRequired')}
      </span>
    );
  };

  const handleSaveToggle = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      alert('Please login to save and track welfare schemes.');
      return;
    }

    setIsSaving(true);
    try {
      if (isSaved) {
        await savedApi.removeSaved(scheme.schemeId);
        setIsSaved(false);
        if (onSavedChange) onSavedChange(scheme.schemeId, false);
      } else {
        await savedApi.saveScheme(scheme.schemeId, { applicationStatus: 'Not Started' });
        setIsSaved(true);
        if (onSavedChange) onSavedChange(scheme.schemeId, true);
      }
    } catch (err) {
      console.error('Error saving scheme:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate days remaining to deadline
  const deadlineDate = scheme.applicationDeadline || scheme.deadline;
  const calculateDaysRemaining = () => {
    if (!deadlineDate) return null;
    const diff = new Date(deadlineDate) - new Date();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const daysRemaining = calculateDaysRemaining();

  return (
    <div className="gov-card flex flex-col justify-between overflow-hidden border border-slate-200/90 hover:border-blue-400 transition-all group bg-white">
      <div>
        {/* Top bar: Category, Gov Tag, Version & Bookmark */}
        <div className="p-5 pb-3">
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="gov-badge bg-slate-100 text-slate-700 font-bold border border-slate-200">
                {scheme.category}
              </span>
              <span className="gov-badge bg-blue-50 text-blue-900 border border-blue-200">
                {scheme.government === 'Central' ? '🇮🇳 Central Govt' : `🏛️ ${scheme.state}`}
              </span>
              {scheme.version && scheme.version > 1 && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-900 border border-purple-200">
                  v{scheme.version}
                </span>
              )}
            </div>

            {/* Bookmark button */}
            <button
              onClick={handleSaveToggle}
              disabled={isSaving}
              className={`p-1.5 rounded-lg border transition-colors ${
                isSaved
                  ? 'bg-amber-100 border-amber-300 text-amber-700'
                  : 'border-slate-200 text-slate-400 hover:text-amber-600 hover:bg-slate-50'
              }`}
              title={isSaved ? 'Remove from Saved' : 'Save Scheme'}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-600' : ''}`} />
            </button>
          </div>

          {/* Scheme Name */}
          <Link
            to={`/schemes/${scheme.schemeId}`}
            className="block text-lg font-bold text-slate-900 group-hover:text-blue-900 transition-colors leading-snug"
          >
            {scheme.schemeName}
          </Link>

          {/* Department if present */}
          {scheme.department && (
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              {scheme.department}
            </p>
          )}

          {/* Short description */}
          <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
            {scheme.description}
          </p>
        </div>

        {/* Benefits Highlight Callout */}
        <div className="mx-5 my-2 p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 text-emerald-950">
          <div className="flex items-start gap-2">
            <Award className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Key Benefit
              </p>
              <p className="text-xs font-semibold text-emerald-900 mt-0.5 line-clamp-2">
                {scheme.benefits}
              </p>
            </div>
          </div>
        </div>

        {/* Upcoming Status Banner if Applicable */}
        {isUpcoming && scheme.applicationStartDate && (
          <div className="mx-5 my-1.5 p-2 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-700 shrink-0" />
            <span className="text-[11px]">
              Application Window Opens: <strong>{scheme.applicationStartDate}</strong>
            </span>
          </div>
        )}

        {/* Eligibility Status & Required Docs Preview */}
        <div className="px-5 py-2.5 space-y-2 text-xs border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Scheme Status:</span>
            {getStatusBadge()}
          </div>

          {/* Required Documents Pill Preview */}
          {scheme.documentsRequired && scheme.documentsRequired.length > 0 && (
            <div className="flex items-center gap-1.5 text-slate-600 text-[11px]">
              <FileCheck className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              <span className="font-medium text-slate-700">Documents:</span>
              <span className="truncate text-slate-500">
                {scheme.documentsRequired.slice(0, 2).join(', ')}
                {scheme.documentsRequired.length > 2 && ` +${scheme.documentsRequired.length - 2} more`}
              </span>
            </div>
          )}

          {/* Deadline */}
          {deadlineDate && (
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>Deadline: {deadlineDate}</span>
              </span>
              {daysRemaining !== null && !isClosed && (
                <span
                  className={`font-semibold ${
                    daysRemaining <= 15
                      ? 'text-red-600 bg-red-50 px-1.5 py-0.2 rounded'
                      : 'text-slate-600'
                  }`}
                >
                  {daysRemaining} {t('daysRemaining')}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4 bg-white border-t border-slate-200 flex items-center gap-2">
        <Link
          to={`/schemes/${scheme.schemeId}`}
          className="flex-1 py-2 px-3 text-center text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center gap-1"
        >
          {t('viewDetails')}
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>

        {isUpcoming ? (
          <button
            onClick={() => alert(`This scheme will open for applications on ${scheme.applicationStartDate || 'the announced date'}. Bookmark it to receive deadline alerts!`)}
            className="flex-1 py-2 px-3 text-center text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors flex items-center justify-center gap-1 shadow-sm"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Upcoming Scheme</span>
          </button>
        ) : onCheckEligibility ? (
          <button
            onClick={() => onCheckEligibility(scheme)}
            className="flex-1 py-2 px-3 text-center text-xs font-semibold text-white bg-blue-900 hover:bg-blue-950 rounded-lg transition-colors flex items-center justify-center gap-1 shadow-sm"
          >
            {t('checkEligibility')}
          </button>
        ) : (
          <a
            href={scheme.applicationUrl || scheme.sourceUrl || 'https://www.myscheme.gov.in'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2 px-3 text-center text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors flex items-center justify-center gap-1 shadow-sm"
          >
            {t('applyNow')}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
};

