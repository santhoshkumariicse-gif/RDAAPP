import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { driverAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import DriverCard from '../components/driver/DriverCard';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Search, MapPin, Calendar, ShieldCheck } from 'lucide-react';

const LICENSE_TYPES = ['', 'HGMV', 'MGV', 'Trailer', 'CEV', 'HazMat'];

export default function SearchDrivers() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [filters, setFilters] = useState({ city: '', licenseType: '', date: '' });

  useEffect(() => {
    doSearch(1);
  }, []);

  const doSearch = async (p = 1) => {
    setLoading(true);
    try {
      const params = { page: p, limit: 12 };
      if (filters.city) params.city = filters.city;
      if (filters.licenseType) params.licenseType = filters.licenseType;
      if (filters.date) params.date = filters.date;

      const { data } = await driverAPI.search(params);
      setDrivers(data.drivers || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
      setPage(p);
    } catch {
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    doSearch(page);
  };

  const handleBook = (driver) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'owner') {
      toast.error('Only lorry owners can book drivers');
      return;
    }
    navigate(`/book/${driver.id}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Page Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-black text-white tracking-tight mb-2">Find Your Driver</h1>
        <p className="text-slate-400">Search through our vetted network of professional HGV drivers.</p>
      </div>

      {/* Search & Filters */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-panel p-8 rounded-3xl mb-12 premium-border"
      >
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
          <div className="md:col-span-1">
            <label className="label flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 text-red-500" />
              City / Location
            </label>
            <div className="relative group">
              <input 
                className="input pr-4" 
                placeholder="e.g. Mumbai"
                value={filters.city} 
                onChange={(e) => setFilters({ ...filters, city: e.target.value })} 
              />
            </div>
          </div>
          
          <div>
            <label className="label flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-red-500" />
              License Type
            </label>
            <select 
              className="input pr-8" 
              value={filters.licenseType}
              onChange={(e) => setFilters({ ...filters, licenseType: e.target.value })}
            >
              {LICENSE_TYPES.map((l) => <option key={l} value={l}>{l || 'Any License'}</option>)}
            </select>
          </div>

          <div>
            <label className="label flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-red-500" />
              Required On
            </label>
            <input 
              type="date" 
              className="input" 
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })} 
            />
          </div>

          <button 
            type="submit" 
            className="btn-primary flex items-center justify-center gap-2 py-3 w-full"
            disabled={loading}
          >
            {loading ? (
              <div className="spinner h-5 w-5 border-2" />
            ) : (
              <>
                <Search className="w-5 h-5" /> 
                <span className="font-bold">Find Drivers</span>
              </>
            )}
          </button>
        </form>
      </motion.div>

      {/* Results Section */}
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-xl font-bold text-white flex items-center gap-3">
          Available Results
          <span className="bg-red-500/10 text-red-500 text-xs px-3 py-1 rounded-full border border-red-500/20">
            {total} Profiles
          </span>
        </h2>
        
        <div className="flex items-center gap-4 text-sm text-slate-500">
           <span>Sort: </span>
           <span className="text-white font-bold">Recommended</span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 space-y-4">
          <div className="spinner h-12 w-12 border-4" />
          <p className="text-slate-500 animate-pulse font-medium italic">Searching our secure network...</p>
        </div>
      ) : drivers.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-32 glass-panel rounded-[40px] border-dashed border-white/5"
        >
          <Search className="w-20 h-20 mx-auto mb-6 text-slate-600 opacity-20" />
          <p className="text-2xl font-black text-white mb-2">No Drivers Found</p>
          <p className="text-slate-400 max-w-xs mx-auto">Try broadening your search criteria or checking different dates.</p>
        </motion.div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {drivers.map((d, index) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
              >
                <DriverCard driver={d} onBook={user?.role === 'owner' ? handleBook : null} />
              </motion.div>
            ))}
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex justify-center items-center gap-6 mt-16 pb-12">
              <button 
                disabled={page === 1} 
                onClick={() => { window.scrollTo(0,0); doSearch(page - 1); }} 
                className="btn-secondary py-3 px-8 disabled:opacity-20 transition-all font-bold"
              >
                Previous
              </button>
              <div className="flex items-center gap-2">
                {[...Array(pages)].map((_, i) => (
                   <button 
                     key={i}
                     onClick={() => { window.scrollTo(0,0); doSearch(i+1); }}
                     className={`w-10 h-10 rounded-xl font-bold transition-all ${page === i + 1 ? 'bg-red-600 text-white' : 'bg-white/5 text-slate-500 hover:bg-white/10'}`}
                   >
                     {i + 1}
                   </button>
                ))}
              </div>
              <button 
                disabled={page === pages} 
                onClick={() => { window.scrollTo(0,0); doSearch(page + 1); }} 
                className="btn-secondary py-3 px-8 disabled:opacity-20 transition-all font-bold"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
