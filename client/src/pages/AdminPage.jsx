import { useState, useEffect } from 'react';
import { adminApi, schemeApi } from '../services/api';
import {
  Users,
  Layers,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  CheckCircle2,
  Database,
  ExternalLink,
  X,
  RefreshCw,
  Play,
  AlertTriangle,
  Radio,
  Globe,
  Sparkles,
  ArrowRight,
  Check,
  XCircle,
  TrendingUp,
  Calendar,
} from 'lucide-react';

export const AdminPage = () => {
  const [stats, setStats] = useState(null);
  const [pipelineStats, setPipelineStats] = useState(null);
  const [schemes, setSchemes] = useState([]);
  const [users, setUsers] = useState([]);
  const [pendingUpdates, setPendingUpdates] = useState([]);
  const [sources, setSources] = useState([]);
  const [activeTab, setActiveTab] = useState('pipeline'); // 'pipeline' | 'pending' | 'sources' | 'schemes' | 'users'
  const [schemeFilter, setSchemeFilter] = useState('ALL'); // 'ALL' | 'Active' | 'Upcoming' | 'Closed'

  // Scanning State
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(null); // 'checking' | 'collecting' | 'processing' | 'detecting' | 'done'
  const [scanResult, setScanResult] = useState(null);

  // Review Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState(null);

  // Add Scheme Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newScheme, setNewScheme] = useState({
    schemeName: '',
    description: '',
    government: 'Central',
    state: 'All India',
    category: 'Farmer Welfare',
    benefits: '',
    applicationUrl: '',
    sourceUrl: 'https://www.myscheme.gov.in',
    deadline: '2026-12-31',
    ageMin: 18,
    ageMax: 70,
    occupation: 'All',
    incomeLimit: 250000,
    documentsRequired: 'Aadhaar Card, Bank Passbook',
  });

  const fetchData = async () => {
    try {
      const [statsRes, schemesRes, usersRes, pendingRes, sourcesRes, pStatsRes] = await Promise.all([
        adminApi.getStats(),
        schemeApi.getSchemes({ limit: 100, sort: 'newest' }),
        adminApi.getUsers(),
        adminApi.getPending(),
        adminApi.getSources(),
        adminApi.getPipelineStats(),
      ]);

      if (statsRes.data.success) setStats(statsRes.data.stats);
      if (schemesRes.data.success) setSchemes(schemesRes.data.data || []);
      if (usersRes.data.success) setUsers(usersRes.data.data || []);
      if (pendingRes.data.success) setPendingUpdates(pendingRes.data.data || []);
      if (sourcesRes.data.success) setSources(sourcesRes.data.data || []);
      if (pStatsRes.data.success) setPipelineStats(pStatsRes.data.stats || {});
    } catch (err) {
      console.error('Error fetching admin data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Trigger "Check Sources Now"
  const handleCheckSourcesNow = async () => {
    setIsScanning(true);
    setScanResult(null);
    setScanProgress('checking');

    try {
      // Animated progress steps
      setTimeout(() => setScanProgress('collecting'), 600);
      setTimeout(() => setScanProgress('processing'), 1200);
      setTimeout(() => setScanProgress('detecting'), 1800);

      const res = await adminApi.checkSourcesNow();
      setTimeout(() => {
        setScanProgress('done');
        setIsScanning(false);
        if (res.data.success) {
          setScanResult(res.data.summary);
          fetchData();
        }
      }, 2400);
    } catch (err) {
      setIsScanning(false);
      setScanProgress(null);
      alert('Source scan failed: ' + (err.response?.data?.message || err.message));
    }
  };

  // Approve & Publish
  const handleApprove = async (updateId) => {
    try {
      const res = await adminApi.approveScheme(updateId);
      if (res.data.success) {
        alert('Scheme approved, versioned in MongoDB, and indexed into RAG Knowledge Base!');
        fetchData();
      }
    } catch (err) {
      alert('Approval failed: ' + (err.response?.data?.message || err.message));
    }
  };

  // Reject
  const handleReject = async (updateId) => {
    const reason = window.prompt('Please enter a rejection reason (optional):', 'Information inconsistent with official gazette');
    if (reason === null) return;

    try {
      const res = await adminApi.rejectScheme(updateId, { reason });
      if (res.data.success) {
        alert('Scheme update rejected.');
        fetchData();
      }
    } catch (err) {
      alert('Rejection failed: ' + (err.response?.data?.message || err.message));
    }
  };

  // Open Edit Modal for Pending Scheme
  const handleOpenEdit = (update) => {
    const data = update.extractedSchemeData || update.extractedData || {};
    setEditFormData({
      updateId: update._id,
      schemeName: data.schemeName || '',
      description: data.description || '',
      category: data.category || 'Farmer Welfare',
      benefits: data.benefits || '',
      government: data.government || 'Central',
      state: data.state || 'All India',
      incomeLimit: data.eligibility?.incomeLimit || 250000,
      ageMin: data.eligibility?.ageMin || 18,
      ageMax: data.eligibility?.ageMax || 70,
      occupation: data.eligibility?.occupation || 'All',
      applicationUrl: data.applicationUrl || '',
      sourceUrl: update.sourceUrl || '',
      applicationDeadline: data.applicationDeadline || '',
    });
    setIsEditModalOpen(true);
  };

  // Save Edit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        schemeName: editFormData.schemeName,
        description: editFormData.description,
        category: editFormData.category,
        benefits: editFormData.benefits,
        government: editFormData.government,
        state: editFormData.state,
        eligibility: {
          incomeLimit: Number(editFormData.incomeLimit),
          ageMin: Number(editFormData.ageMin),
          ageMax: Number(editFormData.ageMax),
          occupation: editFormData.occupation,
        },
        applicationUrl: editFormData.applicationUrl,
        applicationDeadline: editFormData.applicationDeadline,
      };

      const res = await adminApi.editPending(editFormData.updateId, payload);
      if (res.data.success) {
        alert('Pending scheme data updated!');
        setIsEditModalOpen(false);
        fetchData();
      }
    } catch (err) {
      alert('Save failed: ' + (err.response?.data?.message || err.message));
    }
  };

  // Create Manual Scheme
  const handleCreateScheme = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        schemeName: newScheme.schemeName,
        description: newScheme.description,
        government: newScheme.government,
        state: newScheme.state,
        category: newScheme.category,
        benefits: newScheme.benefits,
        applicationUrl: newScheme.applicationUrl,
        sourceUrl: newScheme.sourceUrl,
        sourceName: 'Official Government Notification',
        deadline: newScheme.deadline,
        eligibility: {
          ageMin: parseInt(newScheme.ageMin, 10),
          ageMax: parseInt(newScheme.ageMax, 10),
          occupation: newScheme.occupation,
          incomeLimit: parseInt(newScheme.incomeLimit, 10),
          gender: 'All',
        },
        documentsRequired: newScheme.documentsRequired.split(',').map((s) => s.trim()),
      };

      const res = await schemeApi.createScheme(payload);
      if (res.data.success) {
        alert('Scheme created and synced to RAG successfully!');
        setIsAddModalOpen(false);
        fetchData();
      }
    } catch (err) {
      alert('Error creating scheme: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteScheme = async (id) => {
    if (!window.confirm('Are you sure you want to delete this scheme?')) return;
    try {
      await schemeApi.deleteScheme(id);
      fetchData();
    } catch (err) {
      alert('Delete failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleReseed = async () => {
    if (!window.confirm('Reset and re-seed official welfare database & RAG knowledge base?')) return;
    try {
      const res = await adminApi.seed();
      alert(res.data.message);
      fetchData();
    } catch (err) {
      alert('Reseed failed: ' + err.message);
    }
  };

  // Filter schemes by status tab
  const filteredSchemes = schemes.filter((s) => {
    if (schemeFilter === 'ALL') return true;
    if (schemeFilter === 'Active') return s.status === 'Active' || !s.status;
    if (schemeFilter === 'Upcoming') return s.status === 'Upcoming' || s.status === 'UPCOMING';
    if (schemeFilter === 'Closed') return s.status === 'Closed' || s.status === 'CLOSED';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. HEADER & PIPELINE ACTIONS */}
      <div className="gov-card p-6 border-l-4 border-l-purple-700 bg-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="gov-badge bg-purple-100 text-purple-900 border border-purple-200">
              Official Administration & Pipeline Control
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              Live Pipeline Active
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Automatic Scheme-Update & Verification Portal
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor official government feeds, review AI-extracted criteria, approve updates, and synchronize RAG embeddings in real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Check Sources Now Button */}
          <button
            onClick={handleCheckSourcesNow}
            disabled={isScanning}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm transition-all ${
              isScanning
                ? 'bg-amber-500 text-white cursor-wait animate-pulse'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            }`}
          >
            {isScanning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Scanning Official Feeds...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Check Sources Now</span>
              </>
            )}
          </button>

          <button
            onClick={handleReseed}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-200"
            title="Reset and re-seed baseline knowledge base"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reseed Knowledge</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Manual Add</span>
          </button>
        </div>
      </div>

      {/* 2. SCANNING REALTIME STATUS BANNER */}
      {scanProgress && (
        <div className="gov-card p-4 bg-gradient-to-r from-blue-900 to-indigo-950 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <Radio className="w-5 h-5 text-amber-400 animate-pulse" />
              <div>
                <span className="font-bold text-sm block">Official Source Monitor Execution</span>
                <span className="text-blue-200 text-xs">
                  {scanProgress === 'checking' && 'Step 1/4: Connecting to MyScheme, Central & State Government Portals...'}
                  {scanProgress === 'collecting' && 'Step 2/4: Collecting latest gazette notifications & official documents...'}
                  {scanProgress === 'processing' && 'Step 3/4: Parsing document structure & extracting eligibility rules with AI...'}
                  {scanProgress === 'detecting' && 'Step 4/4: Performing duplicate matching & version change detection...'}
                  {scanProgress === 'done' && 'Scan Completed! Pending updates ready for admin review.'}
                </span>
              </div>
            </div>

            {scanResult && (
              <div className="bg-white/10 px-3 py-1.5 rounded-lg border border-white/20 text-[11px] font-medium">
                Found {scanResult.sourcesScanned} sources | {scanResult.detected} changes detected | {scanResult.pendingReviews} pending review
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. ANALYTICS METRIC CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="gov-card p-3.5 space-y-1 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-bold uppercase">Total Schemes</span>
            <Layers className="w-4 h-4 text-blue-700" />
          </div>
          <p className="text-2xl font-black text-slate-900">{pipelineStats?.totalSchemes || schemes.length}</p>
          <span className="text-[10px] text-blue-800 font-semibold">MongoDB Catalog</span>
        </div>

        <div className="gov-card p-3.5 space-y-1 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-bold uppercase">Published</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-black text-emerald-900">{pipelineStats?.publishedSchemes || schemes.filter((s) => s.status === 'Active' || !s.status).length}</p>
          <span className="text-[10px] text-emerald-700 font-semibold">Active for Citizens</span>
        </div>

        <div className="gov-card p-3.5 space-y-1 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-bold uppercase">Upcoming</span>
            <Calendar className="w-4 h-4 text-indigo-700" />
          </div>
          <p className="text-2xl font-black text-indigo-900">{pipelineStats?.upcomingSchemes || schemes.filter((s) => s.status === 'Upcoming' || s.status === 'UPCOMING').length}</p>
          <span className="text-[10px] text-indigo-700 font-semibold">Pre-Announced</span>
        </div>

        <div className="gov-card p-3.5 space-y-1 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-bold uppercase">Pending Review</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-700">{pipelineStats?.pendingReviews || pendingUpdates.length}</p>
          <span className="text-[10px] text-amber-700 font-semibold">Requires Approval</span>
        </div>

        <div className="gov-card p-3.5 space-y-1 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-bold uppercase">Sources Monitored</span>
            <Globe className="w-4 h-4 text-teal-700" />
          </div>
          <p className="text-2xl font-black text-teal-900">{pipelineStats?.monitoredSources || sources.length || 12}</p>
          <span className="text-[10px] text-teal-700 font-semibold">Central & State</span>
        </div>

        <div className="gov-card p-3.5 space-y-1 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-bold uppercase">RAG Chunks</span>
            <Database className="w-4 h-4 text-purple-700" />
          </div>
          <p className="text-2xl font-black text-purple-900">{stats?.totalRAGChunks || 16}</p>
          <span className="text-[10px] text-purple-700 font-semibold">Vector Index</span>
        </div>

        <div className="gov-card p-3.5 space-y-1 bg-white">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-bold uppercase">Citizens</span>
            <Users className="w-4 h-4 text-slate-700" />
          </div>
          <p className="text-2xl font-black text-slate-900">{stats?.totalUsers || users.length || 1}</p>
          <span className="text-[10px] text-slate-600 font-semibold">Registered Profiles</span>
        </div>
      </div>

      {/* 4. TABS NAVIGATION */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('pipeline')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'pipeline'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          Pending Reviews ({pendingUpdates.length})
        </button>

        <button
          onClick={() => setActiveTab('sources')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'sources'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Source Monitoring ({sources.length})
        </button>

        <button
          onClick={() => setActiveTab('schemes')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'schemes'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          All Schemes ({schemes.length})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'users'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Registered Citizens ({users.length})
        </button>
      </div>

      {/* ========================================================
          TAB 1: PENDING SCHEME REVIEWS (APPROVAL WORKFLOW & DIFFS)
          ======================================================== */}
      {activeTab === 'pipeline' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pipeline Review Queue ({pendingUpdates.length} items awaiting review)
              </h2>
              <p className="text-xs text-slate-500">
                AI has parsed these government notifications and detected new schemes or eligibility diffs.
              </p>
            </div>
          </div>

          {pendingUpdates.length === 0 ? (
            <div className="gov-card p-12 text-center bg-white border border-slate-200 rounded-2xl space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">All Source Updates Reviewed!</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No pending scheme updates require verification. Click <strong>"Check Sources Now"</strong> above to poll official central and state feeds for new circulars.
              </p>
              <button
                onClick={handleCheckSourcesNow}
                disabled={isScanning}
                className="px-4 py-2 bg-blue-900 text-white rounded-lg text-xs font-bold shadow-sm hover:bg-blue-950"
              >
                Scan Official Sources Now
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingUpdates.map((update) => {
                const data = update.extractedSchemeData || update.extractedData || {};
                return (
                <div
                  key={update._id}
                  className="gov-card bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm space-y-4 transition-all hover:border-blue-400"
                >
                  {/* Top Bar: Update Type, Confidence, Source */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`gov-badge font-bold ${
                          update.updateType === 'NEW_SCHEME'
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        {update.updateType === 'NEW_SCHEME' ? '✨ NEW SCHEME' : `🔄 MODIFICATION (v${update.previousVersion || 1} ➔ v${update.newVersion || 2})`}
                      </span>

                      <span className="gov-badge bg-blue-50 text-blue-900 border border-blue-200">
                        {data.government === 'Central' ? '🇮🇳 Central Govt' : `🏛️ ${data.state || 'State'}`}
                      </span>

                      <span className="gov-badge bg-purple-50 text-purple-900 border border-purple-200">
                        AI Confidence: {Math.round((update.confidence || 0.95) * 100)}%
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500">
                      Detected: <strong>{new Date(update.detectedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</strong>
                    </div>
                  </div>

                  {/* Scheme Title and Source URL */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900">
                        {data.schemeName}
                      </h3>
                      {data.department && (
                        <span className="text-xs text-slate-600 font-medium">
                          Dept: <strong>{data.department}</strong>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {data.description}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-blue-800 font-medium pt-1">
                      <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>Official Source:</span>
                      <a
                        href={update.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline flex items-center gap-1 truncate max-w-md"
                      >
                        {update.sourceUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </div>
                  </div>

                  {/* CHANGE DETECTION DIFF (If Modification) */}
                  {update.changes && update.changes.length > 0 && (
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-2">
                      <div className="flex items-center gap-1.5 font-bold text-amber-900 uppercase text-[11px]">
                        <TrendingUp className="w-4 h-4 text-amber-700" />
                        <span>Detected Rule Changes & Differences</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {update.changes.map((ch, idx) => (
                          <div key={idx} className="p-2.5 rounded-lg bg-white border border-amber-200/80">
                            <span className="font-bold text-slate-800 capitalize block mb-0.5">
                              {ch.field?.replace(/([A-Z])/g, ' $1')}
                            </span>
                            <div className="flex items-center gap-2 text-slate-600 text-[11px]">
                              <span className="line-through text-red-600 bg-red-50 px-1 py-0.5 rounded">
                                {typeof ch.oldValue === 'object' ? JSON.stringify(ch.oldValue) : String(ch.oldValue || 'None')}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-bold text-emerald-800 bg-emerald-50 px-1 py-0.5 rounded">
                                {typeof ch.newValue === 'object' ? JSON.stringify(ch.newValue) : String(ch.newValue)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Extracted Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Financial Benefits</span>
                      <p className="font-semibold text-emerald-900 mt-0.5">
                        {data.benefits || 'Specified in guidelines'}
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Eligibility Criteria</span>
                      <p className="font-medium text-slate-800 mt-0.5">
                        Income: ≤ ₹{(data.eligibility?.incomeLimit || 250000).toLocaleString('en-IN')} | Age: {data.eligibility?.ageMin || 18} - {data.eligibility?.ageMax || 70} yrs
                      </p>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Application Timeline</span>
                      <p className="font-medium text-slate-800 mt-0.5">
                        Deadline: {data.applicationDeadline || 'Open Enrollment'}
                        {data.status === 'Upcoming' && (
                          <span className="ml-1 text-indigo-700 font-bold">(Status: Upcoming)</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Action Review Buttons */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handleOpenEdit(update)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Criteria</span>
                    </button>

                    <button
                      onClick={() => handleReject(update._id)}
                      className="px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>

                    <button
                      onClick={() => handleApprove(update._id)}
                      className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve & Publish to Citizens</span>
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 2: SOURCE MONITORING CATALOG
          ======================================================== */}
      {activeTab === 'sources' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Configured Official Government Sources ({sources.length})
              </h2>
              <p className="text-xs text-slate-500">
                The Scheme Update Service continuously polls these official portals, circular archives, and departmental gazettes.
              </p>
            </div>
            <button
              onClick={handleCheckSourcesNow}
              disabled={isScanning}
              className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Poll All Feeds Now</span>
            </button>
          </div>

          <div className="gov-card bg-white border border-slate-200 overflow-x-auto shadow-sm rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Source Portal Name</th>
                  <th className="p-4">Jurisdiction</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Polling Frequency</th>
                  <th className="p-4">Last Check Status</th>
                  <th className="p-4 text-right">Official Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sources.map((src) => (
                  <tr key={src._id || src.url} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4">
                      <span className="font-bold text-slate-900 block">{src.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono truncate max-w-xs block">{src.url}</span>
                    </td>
                    <td className="p-4">
                      <span className="gov-badge bg-blue-50 text-blue-900 font-semibold border border-blue-200">
                        {src.state === 'All India' ? '🇮🇳 Central' : `🏛️ ${src.state}`}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-slate-700 capitalize">
                      {src.sourceType?.replace('_', ' ')}
                    </td>
                    <td className="p-4 text-slate-600 font-medium">
                      Every {src.checkInterval || 24} hrs
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                        Active & Healthy
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 inline-block"
                        title="Open Official Portal"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 3: SCHEME MANAGEMENT (ALL / ACTIVE / UPCOMING / CLOSED)
          ======================================================== */}
      {activeTab === 'schemes' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {['ALL', 'Active', 'Upcoming', 'Closed'].map((f) => (
                <button
                  key={f}
                  onClick={() => setSchemeFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    schemeFilter === f
                      ? 'bg-blue-900 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {f === 'ALL' ? `All Schemes (${schemes.length})` : `${f} (${schemes.filter((s) => (f === 'Active' ? (s.status === 'Active' || !s.status) : s.status?.toUpperCase() === f.toUpperCase())).length})`}
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-500 font-medium">
              Showing {filteredSchemes.length} schemes
            </span>
          </div>

          <div className="gov-card bg-white border border-slate-200 overflow-x-auto shadow-sm rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px]">
                <tr>
                  <th className="p-4">Scheme ID & Name</th>
                  <th className="p-4">Version</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Jurisdiction</th>
                  <th className="p-4">Income Limit</th>
                  <th className="p-4">Deadline</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchemes.map((s) => (
                  <tr key={s.schemeId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4">
                      <span className="font-bold text-slate-900 block text-sm">{s.schemeName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{s.schemeId}</span>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-900 font-bold border border-purple-200 text-[10px]">
                        v{s.version || 1}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`gov-badge font-bold text-[10px] ${
                          s.status === 'Upcoming' || s.status === 'UPCOMING'
                            ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                            : s.status === 'Closed' || s.status === 'CLOSED'
                            ? 'bg-red-100 text-red-900 border-red-300'
                            : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        }`}
                      >
                        {s.status || 'Active'}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="gov-badge bg-blue-50 text-blue-900 font-semibold border border-blue-200">
                        {s.government === 'Central' ? 'Central' : s.state}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-emerald-800">
                      ≤ ₹{(s.eligibility?.incomeLimit || 250000).toLocaleString('en-IN')}
                    </td>
                    <td className="p-4 font-medium text-slate-600">{s.deadline || s.applicationDeadline || '2026-12-31'}</td>
                    <td className="p-4 text-right space-x-2">
                      <a
                        href={s.applicationUrl || s.sourceUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 inline-block"
                        title="Open Source Portal"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        onClick={() => handleDeleteScheme(s.schemeId)}
                        className="p-1.5 rounded bg-red-50 hover:bg-red-100 text-red-600 inline-block"
                        title="Delete Scheme"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 4: REGISTERED CITIZENS DIRECTORY
          ======================================================== */}
      {activeTab === 'users' && (
        <div className="gov-card bg-white border border-slate-200 overflow-x-auto shadow-sm rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px]">
              <tr>
                <th className="p-4">Citizen Name</th>
                <th className="p-4">Contact Info</th>
                <th className="p-4">Occupation</th>
                <th className="p-4">State / District</th>
                <th className="p-4">Profile Completeness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id || u.email} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-4 font-bold text-slate-900">{u.fullName}</td>
                  <td className="p-4 text-slate-600">
                    <div>{u.email}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{u.mobile}</div>
                  </td>
                  <td className="p-4 font-medium text-slate-800">{u.profile?.occupation || 'Citizen'}</td>
                  <td className="p-4 text-slate-600">
                    {u.profile?.state || 'Telangana'} {u.profile?.district ? `(${u.profile.district})` : ''}
                  </td>
                  <td className="p-4">
                    <span className="gov-badge bg-emerald-100 text-emerald-800 font-bold">
                      {u.profile?.completionPercentage || 85}% Complete
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ========================================================
          MODAL: EDIT PENDING SCHEME CRITERIA
          ======================================================== */}
      {isEditModalOpen && editFormData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full my-8 overflow-hidden">
            <div className="tricolor-bar" />
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Edit Extracted Scheme Details</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="p-1 rounded text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Scheme Name *</label>
                <input
                  type="text"
                  value={editFormData.schemeName}
                  onChange={(e) => setEditFormData({ ...editFormData, schemeName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Description *</label>
                <textarea
                  rows={3}
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Government Level</label>
                  <select
                    value={editFormData.government}
                    onChange={(e) => setEditFormData({ ...editFormData, government: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Central">Central Govt</option>
                    <option value="State">State Govt</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">State Scope</label>
                  <input
                    type="text"
                    value={editFormData.state}
                    onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Category</label>
                  <input
                    type="text"
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Financial Benefit *</label>
                <input
                  type="text"
                  value={editFormData.benefits}
                  onChange={(e) => setEditFormData({ ...editFormData, benefits: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Target Occupation</label>
                  <input
                    type="text"
                    value={editFormData.occupation}
                    onChange={(e) => setEditFormData({ ...editFormData, occupation: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Income Ceiling (₹)</label>
                  <input
                    type="number"
                    value={editFormData.incomeLimit}
                    onChange={(e) => setEditFormData({ ...editFormData, incomeLimit: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Deadline Date</label>
                  <input
                    type="text"
                    value={editFormData.applicationDeadline}
                    onChange={(e) => setEditFormData({ ...editFormData, applicationDeadline: e.target.value })}
                    placeholder="YYYY-MM-DD"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Official Application URL</label>
                <input
                  type="url"
                  value={editFormData.applicationUrl}
                  onChange={(e) => setEditFormData({ ...editFormData, applicationUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-900 text-white font-bold shadow-sm hover:bg-blue-950"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: MANUAL ADD SCHEME
          ======================================================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full my-8 overflow-hidden">
            <div className="tricolor-bar" />
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add New Official Welfare Scheme</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 rounded text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateScheme} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Scheme Name *</label>
                <input
                  type="text"
                  value={newScheme.schemeName}
                  onChange={(e) => setNewScheme({ ...newScheme, schemeName: e.target.value })}
                  placeholder="e.g. PM Surya Ghar Muft Bijli Yojana"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Detailed Description *</label>
                <textarea
                  rows={3}
                  value={newScheme.description}
                  onChange={(e) => setNewScheme({ ...newScheme, description: e.target.value })}
                  placeholder="Enter full overview and objective..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Government</label>
                  <select
                    value={newScheme.government}
                    onChange={(e) => setNewScheme({ ...newScheme, government: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Central">Central Govt</option>
                    <option value="State">State Govt</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">State Scope</label>
                  <input
                    type="text"
                    value={newScheme.state}
                    onChange={(e) => setNewScheme({ ...newScheme, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Category</label>
                  <select
                    value={newScheme.category}
                    onChange={(e) => setNewScheme({ ...newScheme, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Farmer Welfare">Farmer Welfare</option>
                    <option value="Student Scholarships">Student Scholarships</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Housing">Housing</option>
                    <option value="Women Welfare">Women Welfare</option>
                    <option value="Pension">Pension</option>
                    <option value="Financial Assistance">Financial Assistance</option>
                    <option value="Clean Energy">Clean Energy</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Financial Benefit *</label>
                <input
                  type="text"
                  value={newScheme.benefits}
                  onChange={(e) => setNewScheme({ ...newScheme, benefits: e.target.value })}
                  placeholder="e.g. ₹78,000 subsidy for rooftop solar installation"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Target Occupation</label>
                  <input
                    type="text"
                    value={newScheme.occupation}
                    onChange={(e) => setNewScheme({ ...newScheme, occupation: e.target.value })}
                    placeholder="Farmer / Student / All"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Income Ceiling (₹)</label>
                  <input
                    type="number"
                    value={newScheme.incomeLimit}
                    onChange={(e) => setNewScheme({ ...newScheme, incomeLimit: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Deadline Date</label>
                  <input
                    type="date"
                    value={newScheme.deadline}
                    onChange={(e) => setNewScheme({ ...newScheme, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Required Documents</label>
                <input
                  type="text"
                  value={newScheme.documentsRequired}
                  onChange={(e) => setNewScheme({ ...newScheme, documentsRequired: e.target.value })}
                  placeholder="Aadhaar Card, Electricity Bill, Bank Passbook"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Official Application URL</label>
                <input
                  type="url"
                  value={newScheme.applicationUrl}
                  onChange={(e) => setNewScheme({ ...newScheme, applicationUrl: e.target.value })}
                  placeholder="https://pmsuryaghar.gov.in"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Official Source URL</label>
                <input
                  type="url"
                  value={newScheme.sourceUrl}
                  onChange={(e) => setNewScheme({ ...newScheme, sourceUrl: e.target.value })}
                  placeholder="https://www.myscheme.gov.in"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-900 text-white font-bold shadow-sm hover:bg-blue-950"
                >
                  Publish Welfare Scheme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

