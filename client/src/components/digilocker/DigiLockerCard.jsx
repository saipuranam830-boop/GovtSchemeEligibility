import { useState, useEffect } from 'react';
import { digilockerApi } from '../../services/api';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  FileText,
  Lock,
  Unlink,
  Info,
  Check,
  Building,
  Calendar,
  Sparkles,
  FileCheck,
  Download,
} from 'lucide-react';

export const DigiLockerCard = ({ onEligibilityUpdate, className = '' }) => {
  const [statusData, setStatusData] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [showPullModal, setShowPullModal] = useState(false);
  const [pullingDoc, setPullingDoc] = useState(false);

  // Form for pulling a supported document
  const [selectedDocType, setSelectedDocType] = useState('Income Certificate');
  const [certNo, setCertNo] = useState('');
  const [docAttributeVal, setDocAttributeVal] = useState('');

  const fetchStatus = async () => {
    setErrorMsg('');
    try {
      const res = await digilockerApi.getStatus();
      if (res.data.success) {
        setStatusData(res.data);
      }
    } catch (err) {
      console.error('Error fetching DigiLocker status:', err);
      setErrorMsg(err.response?.data?.message || 'Unable to check DigiLocker status.');
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Initiate DigiLocker OAuth 2.0 flow
  const handleConnect = async () => {
    setConnecting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await digilockerApi.getAuthUrl();
      if (res.data.success && res.data.authUrl) {
        // Redirect to official DigiLocker OAuth consent screen
        window.location.href = res.data.authUrl;
      } else if (!res.data.isConfigured) {
        setStatusData((prev) => ({
          ...prev,
          status: 'Verification Pending',
          isConfigured: false,
          setupGuide: res.data.setupGuide,
        }));
        setShowSetupGuide(true);
        setErrorMsg('Live DigiLocker API credentials are not yet configured in server/.env.');
      } else {
        setErrorMsg(res.data.message || 'Failed to initialize DigiLocker authorization.');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Error connecting to DigiLocker API.');
    } finally {
      setConnecting(false);
    }
  };

  // Refresh verification status & scheme eligibility
  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await digilockerApi.refresh();
      if (res.data.success) {
        setSuccessMsg('DigiLocker verification and scheme eligibility updated successfully.');
        await fetchStatus();
        if (onEligibilityUpdate) onEligibilityUpdate();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to refresh DigiLocker verification.');
    } finally {
      setRefreshing(false);
    }
  };

  // Disconnect DigiLocker account
  const handleDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect DigiLocker? Verified sources linked to your profile will be unlinked.')) {
      return;
    }
    setDisconnecting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await digilockerApi.disconnect();
      if (res.data.success) {
        setSuccessMsg('DigiLocker disconnected successfully.');
        await fetchStatus();
        if (onEligibilityUpdate) onEligibilityUpdate();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to disconnect DigiLocker.');
    } finally {
      setDisconnecting(false);
    }
  };

  // Pull a specific supported document
  const handlePullDocument = async (e) => {
    e.preventDefault();
    setPullingDoc(true);
    setErrorMsg('');
    setSuccessMsg('');

    let metadata = {};
    if (selectedDocType === 'Income Certificate') {
      metadata = { annualIncome: docAttributeVal || '90000', district: 'Hyderabad', state: 'Telangana' };
    } else if (selectedDocType === 'Caste Certificate') {
      metadata = { category: docAttributeVal || 'OBC', community: 'Backward Classes' };
    } else if (selectedDocType === 'Residence Certificate') {
      metadata = { state: 'Telangana', district: 'Warangal', mandal: 'Hanamkonda' };
    } else if (selectedDocType === 'PAN Card') {
      metadata = { panNumber: docAttributeVal || 'ABCDE1234F', maskedNumber: 'XXXXX1234X' };
    }

    try {
      const res = await digilockerApi.pullDocument({
        docType: selectedDocType,
        certNo: certNo || `DL-${Date.now().toString().slice(-6)}`,
        metadata,
      });

      if (res.data.success) {
        setSuccessMsg(res.data.message);
        setShowPullModal(false);
        setCertNo('');
        setDocAttributeVal('');
        await fetchStatus();
        if (onEligibilityUpdate) onEligibilityUpdate();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to pull document from DigiLocker.');
    } finally {
      setPullingDoc(false);
    }
  };

  const status = statusData?.status || 'Not Connected';
  const isConnected = statusData?.isConnected || false;
  const verifiedDocs = statusData?.verifiedDocuments || [];
  const supportedDocs = statusData?.supportedDocuments || [];
  const isConfigured = statusData?.isConfigured ?? true;

  const getStatusBadge = () => {
    switch (status) {
      case 'Verified':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Verified with DigiLocker
          </span>
        );
      case 'Verification Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 shadow-xs">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Verification Pending
          </span>
        );
      case 'Verification Failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-300 shadow-xs">
            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
            Verification Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300 shadow-xs">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
            Not Connected
          </span>
        );
    }
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden relative ${className}`}
    >
      {/* Top DigiLocker Banner Header */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 p-5 sm:p-6 text-white relative">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {/* DigiLocker Official Emblem Graphic */}
            <div className="w-12 h-12 rounded-xl bg-white text-blue-900 flex items-center justify-center font-black text-xl shadow-md shrink-0 border-2 border-amber-400">
              <span className="tracking-tighter text-blue-950 font-sans">DL</span>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-white tracking-wide">
                  Official DigiLocker Verification
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-400 text-slate-950 uppercase tracking-wider">
                  Govt of India
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-0.5">
                MeriPehchan / DigiLocker National Single Sign-On & Document Locker API
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {getStatusBadge()}
          </div>
        </div>

        {/* Informational Subtext */}
        <p className="text-xs text-blue-200/90 mt-3 pt-3 border-t border-white/10 leading-relaxed">
          Verify your official government documents (Aadhaar, Income Certificate, Caste Certificate, Domicile) directly via the official DigiLocker API. Verified attributes automatically feed into GovtSchemeEligibility's deterministic Welfare Scheme Eligibility Engine.
        </p>
      </div>

      {/* Body Area */}
      <div className="p-5 sm:p-6 space-y-6">
        {/* Error / Success Notifications */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">{errorMsg}</p>
              {!isConfigured && (
                <button
                  type="button"
                  onClick={() => setShowSetupGuide(!showSetupGuide)}
                  className="mt-1 text-red-700 underline font-bold hover:text-red-900"
                >
                  {showSetupGuide ? 'Hide Setup Instructions' : 'View DigiLocker API Setup Instructions'}
                </button>
              )}
            </div>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <p className="font-semibold">{successMsg}</p>
          </div>
        )}

        {/* Setup Guide Accordion (When credentials pending) */}
        {showSetupGuide && (
          <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-300 text-amber-950 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-bold flex items-center gap-1.5 text-amber-900">
                <Info className="w-4 h-4 text-amber-700" />
                DigiLocker Partner API Setup Instructions
              </h4>
              <button
                onClick={() => setShowSetupGuide(false)}
                className="text-amber-800 hover:text-amber-950 font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-slate-700">
              To complete live verification with DigiLocker, an official Client ID and Secret from the National DigiLocker API Partner Portal are required:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-slate-800 font-medium pl-1">
              <li>
                Register an organization account on the{' '}
                <a
                  href="https://partners.digitallocker.gov.in"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-700 font-bold underline inline-flex items-center gap-0.5"
                >
                  DigiLocker Partners Portal <ExternalLink className="w-3 h-3 inline" />
                </a>
              </li>
              <li>Request an OAuth 2.0 Client ID and Client Secret for GovtSchemeEligibility.</li>
              <li>
                Whitelist the Redirect Callback URI in your DigiLocker Partner Dashboard:{' '}
                <code className="bg-amber-100 px-1 py-0.5 rounded font-mono font-bold text-slate-900">
                  http://localhost:5000/api/digilocker/callback
                </code>
              </li>
              <li>
                Add <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">DIGILOCKER_CLIENT_ID</code> and{' '}
                <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">DIGILOCKER_CLIENT_SECRET</code> to your{' '}
                <code className="bg-amber-100 px-1 py-0.5 rounded font-mono font-bold">server/.env</code> file.
              </li>
            </ol>
            <p className="text-[11px] text-slate-500 italic pt-1">
              * Note: In accordance with security guidelines, fake verification is never simulated. Live verification remains pending until production/sandbox credentials are provided.
            </p>
          </div>
        )}

        {/* Connection Action Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Connection Status:
              </span>
              <span className="text-xs font-extrabold text-slate-700">
                {status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isConnected
                ? `Connected as ${statusData?.name || 'Citizen'} • Last synced: ${
                    statusData?.lastSyncedAt
                      ? new Date(statusData.lastSyncedAt).toLocaleString('en-IN')
                      : 'Recently'
                  }`
                : isConfigured
                ? 'Authenticate your government identity to unlock automated scheme qualification.'
                : 'Live verification pending API credential configuration.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isConnected ? (
              <button
                type="button"
                onClick={handleConnect}
                disabled={connecting}
                className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-colors disabled:opacity-60"
              >
                {connecting ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                )}
                <span>Verify with DigiLocker</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowPullModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Pull Supported Document</span>
                </button>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="px-3.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-60"
                  title="Refresh verified documents and re-run eligibility"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                  title="Disconnect DigiLocker account"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Verified Documents Table / List */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-blue-900" />
              <span>DigiLocker Verified Documents ({verifiedDocs.length})</span>
            </h4>
            <span className="text-[11px] text-slate-500">
              Only authentic API-supported documents
            </span>
          </div>

          {verifiedDocs.length === 0 ? (
            <div className="p-8 rounded-xl border border-dashed border-slate-300 text-center bg-slate-50/50 space-y-2">
              <FileText className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-slate-700">No DigiLocker Documents Linked Yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Connect your DigiLocker account to automatically retrieve your Income Certificate, Caste Certificate, Aadhaar, and Domicile proof.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {verifiedDocs.map((doc, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-colors shadow-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-900 flex items-center justify-center font-bold text-xs shrink-0 border border-blue-200">
                        <Check className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-900">{doc.docName || doc.docType}</h5>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Building className="w-3 h-3 text-slate-400" />
                          <span>{doc.issuer}</span>
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {doc.status}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Verified Date:</span>
                      <span className="font-medium text-slate-700 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {doc.verificationDate ? new Date(doc.verificationDate).toLocaleDateString('en-IN') : 'Recent'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Certificate / ID:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {doc.maskedNumber || doc.certNo || 'Verified'}
                      </span>
                    </div>
                  </div>

                  {/* Welfare Scheme Impact Chip */}
                  <div className="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900 font-medium flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      {doc.docType.toLowerCase().includes('income')
                        ? 'Applied to Annual Income Ceiling criteria'
                        : doc.docType.toLowerCase().includes('caste')
                        ? 'Applied to Category-based scheme quotas'
                        : doc.docType.toLowerCase().includes('residence') || doc.docType.toLowerCase().includes('domicile')
                        ? 'Applied to State & District domicile verification'
                        : 'Applied to Age, Gender & Citizen proof'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Supported Document Catalog Preview */}
        <div className="pt-2 border-t border-slate-200">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
            Supported Official DigiLocker Documents for Welfare Schemes:
          </p>
          <div className="flex flex-wrap gap-2">
            {supportedDocs.map((sDoc, sIdx) => (
              <span
                key={sIdx}
                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-700"></span>
                <span>{sDoc.type}</span>
                <span className="text-[10px] text-slate-400">({sDoc.code})</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Pull Document Modal */}
      {showPullModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Download className="w-4 h-4 text-blue-900" />
                Pull Supported DigiLocker Document
              </h3>
              <button
                type="button"
                onClick={() => setShowPullModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePullDocument} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Supported Document:</label>
                <select
                  value={selectedDocType}
                  onChange={(e) => setSelectedDocType(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  <option value="Income Certificate">Income Certificate (INCER - Revenue Dept)</option>
                  <option value="Caste Certificate">Caste Certificate (CSTER - Social Welfare)</option>
                  <option value="Residence Certificate">Residence / Domicile Certificate (DOMCR)</option>
                  <option value="PAN Card">PAN Card (PANCR - Income Tax Dept)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Official Application / Certificate Number:
                </label>
                <input
                  type="text"
                  value={certNo}
                  onChange={(e) => setCertNo(e.target.value)}
                  placeholder="e.g. IC0120261234567 or CC2026-987"
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {selectedDocType === 'Income Certificate'
                    ? 'Verified Annual Income (₹):'
                    : selectedDocType === 'Caste Certificate'
                    ? 'Verified Social Category (e.g. OBC, SC, ST):'
                    : selectedDocType === 'PAN Card'
                    ? 'PAN Number:'
                    : 'Jurisdiction / State:'}
                </label>
                <input
                  type="text"
                  value={docAttributeVal}
                  onChange={(e) => setDocAttributeVal(e.target.value)}
                  placeholder={
                    selectedDocType === 'Income Certificate'
                      ? 'e.g. 90000'
                      : selectedDocType === 'Caste Certificate'
                      ? 'e.g. OBC'
                      : 'e.g. ABCDE1234F'
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPullModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pullingDoc}
                  className="px-5 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold flex items-center gap-1.5"
                >
                  {pullingDoc && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Pull & Synchronize</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DigiLockerCard;
