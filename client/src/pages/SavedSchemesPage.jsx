import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { savedApi } from '../services/api';
import {
  Bookmark,
  ExternalLink,
  Trash2,
  Clock,
  ChevronRight,
} from 'lucide-react';

export const SavedSchemesPage = () => {
  const [savedList, setSavedList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSaved = async () => {
    setLoading(true);
    try {
      const res = await savedApi.getSaved();
      if (res.data.success) {
        setSavedList(res.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching saved schemes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSaved();
  }, []);

  const handleRemove = async (schemeId) => {
    try {
      await savedApi.removeSaved(schemeId);
      setSavedList((prev) => prev.filter((item) => item.schemeId !== schemeId));
    } catch (err) {
      console.error('Error removing scheme:', err);
    }
  };

  const handleStatusChange = async (schemeId, newStatus) => {
    try {
      await savedApi.saveScheme(schemeId, { applicationStatus: newStatus });
      setSavedList((prev) =>
        prev.map((item) =>
          item.schemeId === schemeId ? { ...item, applicationStatus: newStatus } : item
        )
      );
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const statuses = [
    'Not Started',
    'Documents Prepared',
    'Applied Online',
    'Under Review',
    'Sanctioned',
    'Rejected',
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="gov-card p-6 border-l-4 border-l-blue-900 bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="gov-badge bg-blue-100 text-blue-900 border border-blue-200 mb-1">
            Application Progress Tracker
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            Saved Schemes & Applications
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track your bookmarked schemes, monitor deadlines, and update your application filing progress.
          </p>
        </div>

        <Link
          to="/schemes"
          className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-semibold hover:bg-blue-950 transition-colors shadow-sm"
        >
          + Explore More Schemes
        </Link>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="p-16 text-center text-slate-500 text-sm">
          Loading your bookmarked welfare schemes...
        </div>
      ) : savedList.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
          <Bookmark className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Saved Schemes Yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You can bookmark eligible welfare schemes to track deadlines, prepare checklists, and file applications.
          </p>
          <Link
            to="/schemes"
            className="px-5 py-2.5 bg-blue-900 text-white rounded-xl text-xs font-bold shadow-sm inline-block"
          >
            Browse Welfare Schemes
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {savedList.map((item) => {
            const scheme = item.scheme || {};
            return (
              <div
                key={item.schemeId}
                className="gov-card p-6 border border-slate-200 bg-white space-y-4 shadow-sm hover:border-blue-400 transition-all"
              >
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="gov-badge bg-blue-100 text-blue-900 border border-blue-200 font-bold">
                        {scheme.government === 'Central' ? 'Central Govt' : scheme.state || 'State'}
                      </span>
                      <span className="gov-badge bg-slate-100 text-slate-800 font-semibold">
                        {scheme.category || 'Welfare'}
                      </span>
                      {scheme.deadline && (
                        <span className="text-[11px] text-red-700 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Deadline: {scheme.deadline}
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/schemes/${item.schemeId}`}
                      className="text-lg font-bold text-slate-900 hover:text-blue-900 transition-colors block"
                    >
                      {scheme.schemeName || item.schemeId}
                    </Link>

                    <p className="text-xs text-slate-600 line-clamp-1">{scheme.benefits}</p>
                  </div>

                  {/* Application Status Tracker */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Application Status:
                      </label>
                      <select
                        value={item.applicationStatus || 'Not Started'}
                        onChange={(e) => handleStatusChange(item.schemeId, e.target.value)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg border focus:outline-none ${
                          item.applicationStatus === 'Sanctioned'
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : item.applicationStatus === 'Applied Online' || item.applicationStatus === 'Under Review'
                            ? 'bg-blue-50 text-blue-900 border-blue-300'
                            : 'bg-slate-50 text-slate-800 border-slate-300'
                        }`}
                      >
                        {statuses.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 pt-4 sm:pt-0">
                      <Link
                        to={`/schemes/${item.schemeId}`}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
                        title="View Scheme Details"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Link>

                      {scheme.applicationUrl && (
                        <a
                          href={scheme.applicationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                        >
                          <span>Apply</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      <button
                        onClick={() => handleRemove(item.schemeId)}
                        className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 transition-colors"
                        title="Remove Bookmark"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
