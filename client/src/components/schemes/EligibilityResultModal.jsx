import { useLanguage } from '../../context/LanguageContext';
import {
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  FileText,
  ExternalLink,
  ShieldCheck,
  Info,
} from 'lucide-react';

export const EligibilityResultModal = ({ isOpen, onClose, result, scheme }) => {
  const { t } = useLanguage();

  if (!isOpen || !result) return null;

  const evaluation = result.evaluation || result;
  const currentScheme = scheme || result.scheme || {};

  const status = evaluation.status || 'Potentially Eligible';

  const getStatusColor = () => {
    switch (status) {
      case 'Eligible':
        return 'bg-emerald-50 border-emerald-300 text-emerald-900';
      case 'Potentially Eligible':
        return 'bg-amber-50 border-amber-300 text-amber-900';
      case 'Not Eligible':
        return 'bg-red-50 border-red-300 text-red-900';
      default:
        return 'bg-blue-50 border-blue-300 text-blue-900';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'Eligible':
        return <CheckCircle2 className="w-8 h-8 text-emerald-600" />;
      case 'Potentially Eligible':
        return <AlertTriangle className="w-8 h-8 text-amber-600" />;
      case 'Not Eligible':
        return <XCircle className="w-8 h-8 text-red-600" />;
      default:
        return <HelpCircle className="w-8 h-8 text-blue-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full my-8 overflow-hidden">
        {/* Top Header */}
        <div className="tricolor-bar" />
        <div className="p-6 border-b border-slate-200 flex items-start justify-between bg-slate-50">
          <div>
            <span className="gov-badge bg-blue-100 text-blue-800 border border-blue-200 mb-1.5">
              Deterministic Agent Verification
            </span>
            <h3 className="text-xl font-bold text-slate-900 leading-snug">
              {currentScheme.schemeName || 'Eligibility Evaluation Result'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified against official guidelines from {currentScheme.sourceName || 'Government of India'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Status Banner */}
          <div className={`p-4 rounded-xl border flex items-center gap-4 ${getStatusColor()}`}>
            <div className="shrink-0">{getStatusIcon()}</div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold uppercase tracking-wider">Evaluation Status:</span>
                <span className="text-base font-extrabold">{status}</span>
                {evaluation.confidenceScore !== undefined && (
                  <span className="text-xs px-2 py-0.5 rounded bg-white/80 font-bold border border-current">
                    {evaluation.confidenceScore}% Criteria Match
                  </span>
                )}
              </div>
              <p className="text-xs mt-1 leading-relaxed">{evaluation.explanation}</p>
            </div>
          </div>

          {/* Matched Criteria */}
          {evaluation.matchedCriteria && evaluation.matchedCriteria.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {t('matchedCriteria')} ({evaluation.matchedCriteria.length})
              </h4>
              <div className="space-y-1.5">
                {evaluation.matchedCriteria.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-start gap-2 flex-1 min-w-[200px]">
                      <span className="font-bold text-emerald-800 shrink-0">✓ {item.criterion}:</span>
                      <span>{item.detail}</span>
                    </div>
                    {item.source && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-200/80 text-emerald-900 border border-emerald-400/80 shrink-0 shadow-xs">
                        <ShieldCheck className="w-3 h-3 text-emerald-700" />
                        Verified from {item.source}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Unmatched Criteria */}
          {evaluation.unmatchedCriteria && evaluation.unmatchedCriteria.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-red-600" />
                {t('unmatchedCriteria')} ({evaluation.unmatchedCriteria.length})
              </h4>
              <div className="space-y-1.5">
                {evaluation.unmatchedCriteria.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-red-50/60 border border-red-200 text-xs text-red-950 flex items-start gap-2"
                  >
                    <span className="font-bold text-red-800 shrink-0">✗ {item.criterion}:</span>
                    <span>{item.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing Information */}
          {evaluation.missingInfo && evaluation.missingInfo.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-4 h-4 text-amber-600" />
                {t('missingInfo')} ({evaluation.missingInfo.length})
              </h4>
              <div className="space-y-1.5">
                {evaluation.missingInfo.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200 text-xs text-amber-950 flex items-start gap-2"
                  >
                    <span className="font-bold text-amber-800 shrink-0">ℹ️ {item.criterion}:</span>
                    <span>{item.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Required Documents Checklist */}
          {currentScheme.documentsRequired && currentScheme.documentsRequired.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-700" />
                {t('documentsNeeded')}
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {currentScheme.documentsRequired.map((doc, idx) => (
                  <li
                    key={idx}
                    className="p-2 rounded bg-slate-50 border border-slate-200 flex items-center gap-2 text-slate-700 font-medium"
                  >
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    {doc}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Legal / AI Safety Disclaimer */}
          <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <p leading-relaxed>
              <strong>Official Notice:</strong> {evaluation.disclaimer || t('disclaimer')}
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-sm font-semibold transition-colors"
          >
            Close
          </button>

          {currentScheme.applicationUrl && (
            <a
              href={currentScheme.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              {t('applyNow')} on Official Portal
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
