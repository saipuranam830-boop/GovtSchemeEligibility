import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { schemeApi, eligibilityApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SchemeCard } from '../components/schemes/SchemeCard';
import { EligibilityResultModal } from '../components/schemes/EligibilityResultModal';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';

export const SchemesPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'All'); // 'All' | 'Active' | 'Upcoming' | 'New'
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'All');
  const [selectedState, setSelectedState] = useState(searchParams.get('state') || 'All');
  const [selectedGender, setSelectedGender] = useState('All');
  const [selectedOccupation, setSelectedOccupation] = useState('All');
  const [maxIncome, setMaxIncome] = useState('');
  const [sortBy, setSortBy] = useState('relevance');

  const [selectedResult, setSelectedResult] = useState(null);
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);

  const categories = [
    'All',
    'Farmer Welfare',
    'Agriculture',
    'Student Scholarships',
    'Education',
    'Healthcare',
    'Housing',
    'Women Welfare',
    'Pension',
    'Employment',
    'Financial Assistance',
    'Social Security',
  ];

  const states = [
    'All',
    'All India',
    'Telangana',
    'Andhra Pradesh',
    'Uttar Pradesh',
    'Maharashtra',
    'Bihar',
    'Karnataka',
    'Tamil Nadu',
  ];

  const fetchSchemes = async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (statusFilter && statusFilter !== 'All' && statusFilter !== 'New') params.status = statusFilter;
      if (selectedCategory && selectedCategory !== 'All') params.category = selectedCategory;
      if (selectedState && selectedState !== 'All') params.state = selectedState;
      if (selectedGender && selectedGender !== 'All') params.gender = selectedGender;
      if (selectedOccupation && selectedOccupation !== 'All') params.occupation = selectedOccupation;
      if (maxIncome) params.maxIncome = maxIncome;
      params.sort = statusFilter === 'New' ? 'newest' : sortBy;

      let res;
      if (statusFilter === 'Upcoming') {
        res = await schemeApi.getUpcoming();
      } else if (statusFilter === 'New') {
        res = await schemeApi.getNewSchemes();
      } else {
        res = await schemeApi.getSchemes(params);
      }

      if (res.data.success) {
        setSchemes(res.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching schemes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchemes();
  }, [statusFilter, selectedCategory, selectedState, selectedGender, selectedOccupation, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSchemes();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setSelectedCategory('All');
    setSelectedState('All');
    setSelectedGender('All');
    setSelectedOccupation('All');
    setMaxIncome('');
    setSortBy('relevance');
    setSearchParams({});
  };

  const handleCheckEligibility = async (scheme) => {
    try {
      const activeProfile = user?.profile || {
        occupation: selectedOccupation !== 'All' ? selectedOccupation : 'Farmer',
        state: selectedState !== 'All' ? selectedState : 'Telangana',
        annualIncome: maxIncome ? parseInt(maxIncome, 10) : 90000,
        age: 35,
        landAcres: 2.0,
      };

      const res = await eligibilityApi.checkEligibility({
        schemeId: scheme.schemeId,
        profile: activeProfile,
      });

      if (res.data.success) {
        setSelectedResult(res.data.results);
        setIsResultModalOpen(true);
      }
    } catch (err) {
      console.error('Eligibility check error:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="gov-badge bg-blue-100 text-blue-900 border border-blue-200 mb-1">
            Official Welfare Directory
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Government Welfare Schemes Catalog
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search, filter, and check deterministic eligibility rules across Central & State initiatives.
          </p>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="w-full md:w-96 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search schemes by name or keyword..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white font-semibold text-xs rounded-xl transition-colors shadow-sm"
          >
            Search
          </button>
        </form>
      </div>

      {/* 2. Status & Lifecycle Tabs (All, Active, Upcoming, Recently Updated) */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/80">
        {[
          { id: 'All', label: 'All Verified Schemes', icon: '🇮🇳' },
          { id: 'Active', label: '🟢 Active & Open for Application', icon: '📝' },
          { id: 'Upcoming', label: '⏳ Upcoming & Pre-Announced Schemes', icon: '📢' },
          { id: 'New', label: '✨ Recently Published / Updated', icon: '⚡' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              statusFilter === tab.id
                ? 'bg-blue-900 text-white shadow-sm'
                : 'text-slate-700 hover:bg-white/60'
            }`}
          >
            <span className="mr-1.5">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. Category Quick Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'bg-blue-900 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 3. Main Grid + Filters Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="gov-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-blue-700" />
                Filter Schemes
              </span>
              <button
                onClick={handleResetFilters}
                className="text-[11px] text-blue-700 hover:underline flex items-center gap-1 font-semibold"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            {/* State Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                State / Jurisdiction
              </label>
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium"
              >
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st === 'All' ? 'All States (Central & State)' : st}
                  </option>
                ))}
              </select>
            </div>

            {/* Occupation Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Occupation
              </label>
              <select
                value={selectedOccupation}
                onChange={(e) => setSelectedOccupation(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium"
              >
                <option value="All">All Occupations</option>
                <option value="Farmer">Farmer / Agriculture</option>
                <option value="Student">Student</option>
                <option value="Self-Employed / Business">Self-Employed / Business</option>
                <option value="Street Vendor">Street Vendor</option>
                <option value="Unorganised Worker">Labour / Driver / Artisan</option>
                <option value="Retired / Senior">Senior Citizen</option>
              </select>
            </div>

            {/* Gender Filter */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Beneficiary Gender
              </label>
              <select
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium"
              >
                <option value="All">All Genders</option>
                <option value="Female">Female Only (Women Welfare)</option>
                <option value="Male">Male</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white font-medium"
              >
                <option value="relevance">Relevance</option>
                <option value="newest">Recently Updated</option>
                <option value="deadline">Application Deadline</option>
                <option value="category">Category</option>
              </select>
            </div>
          </div>
        </div>

        {/* Schemes Results Grid */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
            <span>
              Showing <strong>{schemes.length}</strong> official welfare scheme(s)
            </span>
          </div>

          {loading ? (
            <div className="p-16 text-center text-slate-500 text-sm">
              Loading official welfare schemes...
            </div>
          ) : schemes.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <Search className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">No matching schemes found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try adjusting your search query or reset filters to view all available government schemes.
              </p>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-blue-900 text-white rounded-lg text-xs font-semibold shadow-sm"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {schemes.map((scheme) => (
                <SchemeCard
                  key={scheme.schemeId}
                  scheme={scheme}
                  onCheckEligibility={handleCheckEligibility}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Eligibility Modal */}
      <EligibilityResultModal
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        result={selectedResult}
      />
    </div>
  );
};
