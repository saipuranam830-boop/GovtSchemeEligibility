import { useState, useEffect } from 'react';
import { deadlineApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Clock,
  Bell,
  BellOff,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DeadlineMonitoringPage = () => {
  const { user, isAuthenticated } = useAuth();

  const [deadlines, setDeadlines] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(user?.notificationsEnabled ?? true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    const fetchDeadlines = async () => {
      setLoading(true);
      try {
        const res = await deadlineApi.getDeadlines();
        if (res.data.success) {
          setDeadlines(res.data.data.deadlines || []);
          setAlerts(res.data.data.upcomingAlerts || []);
        }
      } catch (err) {
        console.error('Error fetching deadlines:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDeadlines();
  }, []);

  const handleToggleNotifications = async () => {
    if (!isAuthenticated) {
      alert('Please login to manage your deadline notification preferences.');
      return;
    }

    setToggling(true);
    try {
      const res = await deadlineApi.toggleNotifications({ enabled: !notificationsEnabled });
      if (res.data.success) {
        setNotificationsEnabled(res.data.notificationsEnabled);
      }
    } catch (err) {
      console.error('Error toggling notifications:', err);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Notification Toggle */}
      <div className="gov-card p-6 border-l-4 border-l-red-600 bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="gov-badge bg-red-100 text-red-900 border border-red-200 mb-1">
            Autonomous Deadline Monitoring Agent
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            Welfare Scheme Deadlines & Timelines
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Never miss an application cut-off date. Track ongoing fiscal cycles and urgent application windows.
          </p>
        </div>

        {/* Notification Switch */}
        <button
          onClick={handleToggleNotifications}
          disabled={toggling}
          className={`px-4 py-2 rounded-xl border text-xs font-bold transition-colors flex items-center gap-2 ${
            notificationsEnabled
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-slate-100 border-slate-300 text-slate-600'
          }`}
        >
          {notificationsEnabled ? (
            <>
              <Bell className="w-4 h-4 text-emerald-600" />
              <span>Deadline Alerts Active</span>
            </>
          ) : (
            <>
              <BellOff className="w-4 h-4 text-slate-400" />
              <span>Enable Deadline Alerts</span>
            </>
          )}
        </button>
      </div>

      {/* Priority Urgent Alerts Banner */}
      {alerts.length > 0 && (
        <div className="p-5 rounded-2xl bg-red-50/80 border border-red-200 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-red-900">
            <AlertTriangle className="w-4 h-4 text-red-700" />
            <span>High Priority Imminent Deadlines:</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alerts.map((alert, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-white border border-red-200/90 text-xs shadow-xs space-y-1"
              >
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span className="truncate">{alert.schemeName}</span>
                  <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[10px] shrink-0 font-extrabold">
                    {alert.daysRemaining} days left
                  </span>
                </div>
                <p className="text-[11px] text-red-800 leading-relaxed">{alert.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Complete Deadlines Timeline Table */}
      <div className="gov-card bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
            All Monitored Welfare Application Cut-off Dates ({deadlines.length})
          </h3>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-500 text-sm">
            Auditing application cycles and deadlines...
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {deadlines.map((item) => (
              <div
                key={item.schemeId}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="gov-badge bg-slate-100 text-slate-700 font-bold">
                      {item.category}
                    </span>
                    <span
                      className={`gov-badge text-[10px] font-extrabold ${
                        item.urgency === 'Urgent'
                          ? 'bg-red-100 text-red-800 border border-red-300 animate-pulse'
                          : item.urgency === 'Approaching'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      }`}
                    >
                      {item.urgency}
                    </span>
                  </div>

                  <Link
                    to={`/schemes/${item.schemeId}`}
                    className="text-sm sm:text-base font-bold text-slate-900 hover:text-blue-900 transition-colors block"
                  >
                    {item.schemeName}
                  </Link>

                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Cut-off Date: <strong>{item.deadline}</strong></span>
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="text-lg sm:text-xl font-extrabold text-slate-900 block">
                      {item.daysRemaining}
                    </span>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block -mt-1">
                      Days Remaining
                    </span>
                  </div>

                  {item.applicationUrl && (
                    <a
                      href={item.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                    >
                      <span>Apply Now</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
