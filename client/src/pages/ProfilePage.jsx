import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userApi } from '../services/api';
import {
  User,
  MapPin,
  IndianRupee,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Save,
  UploadCloud,
  Check,
  Eye,
  EyeOff,
} from 'lucide-react';

export const ProfilePage = () => {
  const { user, updateUser } = useAuth();

  const [showFullAadhaarProfile, setShowFullAadhaarProfile] = useState(false);

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    age: user?.profile?.age || '',
    gender: user?.profile?.gender || 'Male',
    state: user?.profile?.state || 'Telangana',
    district: user?.profile?.district || '',
    mandal: user?.profile?.mandal || '',
    village: user?.profile?.village || '',
    occupation: user?.profile?.occupation || 'Farmer',
    annualIncome: user?.profile?.annualIncome !== null && user?.profile?.annualIncome !== undefined ? user?.profile?.annualIncome : '',
    landAcres: user?.profile?.landAcres !== undefined && user?.profile?.landAcres !== null ? user?.profile?.landAcres : '',
    category: user?.profile?.category || '',
    isStudent: user?.profile?.isStudent || false,
    isDifferentlyAbled: user?.profile?.isDifferentlyAbled || false,
    isSeniorCitizen: user?.profile?.isSeniorCitizen || false,
    isWidow: user?.profile?.isWidow || false,
    hasWhiteRationCard: user?.profile?.hasWhiteRationCard !== undefined ? user?.profile?.hasWhiteRationCard : true,
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.fullName || '',
        age: user.profile?.age || '',
        gender: user.profile?.gender || 'Male',
        state: user.profile?.state || 'Telangana',
        district: user.profile?.district || '',
        mandal: user.profile?.mandal || '',
        village: user.profile?.village || '',
        occupation: user.profile?.occupation || 'Farmer',
        annualIncome: user.profile?.annualIncome !== null && user.profile?.annualIncome !== undefined ? user.profile?.annualIncome : '',
        landAcres: user.profile?.landAcres !== undefined && user.profile?.landAcres !== null ? user.profile?.landAcres : '',
        category: user.profile?.category || '',
        isStudent: Boolean(user.profile?.isStudent),
        isDifferentlyAbled: Boolean(user.profile?.isDifferentlyAbled),
        isSeniorCitizen: Boolean(user.profile?.isSeniorCitizen),
        isWidow: Boolean(user.profile?.isWidow),
        hasWhiteRationCard: Boolean(user.profile?.hasWhiteRationCard),
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    try {
      const res = await userApi.updateProfile(formData);
      if (res.data.success) {
        updateUser(res.data.data);
        setMessage('Citizen Profile updated successfully! Eligibility criteria updated.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error updating profile.');
    } finally {
      setLoading(false);
    }
  };

  const completion = user?.profile?.completionPercentage || 85;
  const verifiedSources = user?.profile?.verifiedSources || {};
  const certificateNumbers = user?.profile?.certificateNumbers || {};

  // Source attribution badge helper
  const renderSourceTag = (fieldName) => {
    const source = verifiedSources[fieldName];
    if (!source) return null;
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2 py-0.5 rounded-full shadow-xs">
        <Check className="w-3 h-3 text-emerald-700" />
        Source: {source}
      </span>
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in">
      {/* Header & Completion Meter */}
      <div className="gov-card p-6 border-l-4 border-l-blue-900 bg-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="gov-badge bg-blue-100 text-blue-900 border border-blue-200 mb-1">
            Citizen Digital Identity & Verified Sources
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            Citizen Profile & Demographics
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Your profile details serve as primary input parameters for the AI Eligibility Verification Agent.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Upload Documents Shortcut */}
          <Link
            to="/documents"
            className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <UploadCloud className="w-3.5 h-3.5 text-amber-700" />
            <span>Auto-Fill via Docs</span>
          </Link>

          {/* Completion Progress Gauge */}
          <div className="w-36 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600">Complete:</span>
              <span className="text-emerald-700">{completion}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        </div>
      </div>



      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-xs text-red-900 font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. PERSONAL INFORMATION */}
        <div className="gov-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-950 flex items-center gap-2">
              <User className="w-4 h-4 text-blue-700" />
              1. Personal Information
            </h3>
            {(certificateNumbers.aadhaarFull || certificateNumbers.aadhaarMasked) && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold text-blue-950 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  Aadhaar:{' '}
                  {showFullAadhaarProfile
                    ? (certificateNumbers.aadhaarFull || certificateNumbers.aadhaarMasked)
                    : (certificateNumbers.aadhaarMasked || `XXXX XXXX ${(certificateNumbers.aadhaarFull || '1234').slice(-4)}`)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowFullAadhaarProfile(!showFullAadhaarProfile)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 transition-colors shadow-xs cursor-pointer"
                  title={showFullAadhaarProfile ? "Close / Hide Full Aadhaar" : "Open / View Full Aadhaar"}
                >
                  {showFullAadhaarProfile ? (
                    <>
                      <EyeOff className="w-3 h-3 text-slate-600" />
                      <span>Close</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3 text-blue-700" />
                      <span>Open</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Full Name
                </label>
                {renderSourceTag('fullName')}
              </div>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Age (Years)
                </label>
                {renderSourceTag('age')}
              </div>
              <input
                type="number"
                name="age"
                value={formData.age}
                onChange={handleChange}
                placeholder="e.g. 42"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Gender
                </label>
                {renderSourceTag('gender')}
              </div>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* 2. LOCATION & JURISDICTION */}
        <div className="gov-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-950 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-700" />
              2. Location & Administrative Domicile
            </h3>
            {certificateNumbers.residenceCertNo && (
              <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                Ref: {certificateNumbers.residenceCertNo}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  State
                </label>
                {renderSourceTag('state')}
              </div>
              <select
                name="state"
                value={formData.state}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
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
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  District
                </label>
                {renderSourceTag('district')}
              </div>
              <input
                type="text"
                name="district"
                value={formData.district}
                onChange={handleChange}
                placeholder="e.g. Warangal / Siddipet"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Mandal / Taluk
                </label>
                {renderSourceTag('mandal')}
              </div>
              <input
                type="text"
                name="mandal"
                value={formData.mandal}
                onChange={handleChange}
                placeholder="e.g. Warangal Urban"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Village / Town
                </label>
                {renderSourceTag('village')}
              </div>
              <input
                type="text"
                name="village"
                value={formData.village}
                onChange={handleChange}
                placeholder="e.g. Kazipet"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
              />
            </div>
          </div>
        </div>

        {/* 3. ECONOMIC & LAND INFORMATION */}
        <div className="gov-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-950 flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-blue-700" />
              3. Economic & Land Holding Details
            </h3>
            <div className="flex items-center gap-2">
              {certificateNumbers.incomeCertNo && (
                <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Income Cert: {certificateNumbers.incomeCertNo}
                </span>
              )}
              {certificateNumbers.landPassbookNo && (
                <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Land Ref: {certificateNumbers.landPassbookNo}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Primary Occupation
                </label>
                {renderSourceTag('occupation')}
              </div>
              <select
                name="occupation"
                value={formData.occupation}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
              >
                <option value="Farmer">Farmer / Agriculture</option>
                <option value="Student">Student (Class 10+ / College / University)</option>
                <option value="Self-Employed / Business">Self-Employed / Business / Entrepreneur</option>
                <option value="Street Vendor">Street Vendor / Hawker</option>
                <option value="Unorganised Worker">Labour / Driver / Artisan / Construction</option>
                <option value="Retired / Senior">Retired / Senior Citizen</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Annual Family Income (₹)
                </label>
                {renderSourceTag('annualIncome')}
              </div>
              <input
                type="number"
                name="annualIncome"
                value={formData.annualIncome}
                onChange={handleChange}
                placeholder="e.g. 90000"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Land Ownership (Acres)
                </label>
                {renderSourceTag('landAcres')}
              </div>
              <input
                type="number"
                step="0.1"
                name="landAcres"
                value={formData.landAcres}
                onChange={handleChange}
                placeholder="e.g. 2.0"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none font-medium"
              />
            </div>
          </div>
        </div>

        {/* 4. SOCIAL & WELFARE CRITERIA */}
        <div className="gov-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-700" />
              4. Social Category & Welfare Status
            </h3>
            {certificateNumbers.casteCertNo && (
              <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                Caste Cert: {certificateNumbers.casteCertNo}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Social Category
                </label>
                {renderSourceTag('category')}
              </div>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white font-medium"
              >
                <option value="General">General / OC</option>
                <option value="OBC">OBC (Other Backward Class)</option>
                <option value="BC-A">BC-A</option>
                <option value="BC-B">BC-B</option>
                <option value="BC-C">BC-C</option>
                <option value="BC-D">BC-D</option>
                <option value="BC-E">BC-E</option>
                <option value="SC">SC (Scheduled Caste)</option>
                <option value="ST">ST (Scheduled Tribe)</option>
                <option value="EWS">EWS (Economically Weaker Section)</option>
              </select>
            </div>

            {/* Special checkboxes */}
            <div className="grid grid-cols-2 gap-2 pt-4">
              <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  name="hasWhiteRationCard"
                  checked={formData.hasWhiteRationCard}
                  onChange={handleChange}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span>White / BPL Ration Card</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  name="isDifferentlyAbled"
                  checked={formData.isDifferentlyAbled}
                  onChange={handleChange}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span>Differently Abled (PwD)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-slate-500">
            * Changes directly calibrate the deterministic scheme eligibility engine.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving Profile...' : 'Save Profile Details'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
