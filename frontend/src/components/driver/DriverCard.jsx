import { Star, MapPin, Award, Briefcase, ChevronRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function DriverCard({ driver, onBook }) {
  const user = driver.user || {};
  const rating = driver.averageRating || 0;
  
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className={`glass-panel p-6 rounded-[32px] premium-border flex flex-col gap-6 group relative overflow-hidden ${driver.isFeatured ? 'bg-red-600/5' : ''}`}
    >
      {/* Featured Ribbon */}
      {driver.isFeatured && (
        <div className="absolute top-0 right-0">
          <div className="bg-red-600 text-[10px] font-black uppercase tracking-tighter px-6 py-1 rotate-45 translate-x-[20px] translate-y-[10px] shadow-lg">
            Featured
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="relative">
          {user.avatar ? (
            <img 
              src={user.avatar} 
              alt={user.name} 
              className="w-16 h-16 rounded-2xl object-cover ring-2 ring-red-500/20"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl font-black text-2xl flex items-center justify-center bg-gradient-to-br from-red-600/20 to-rose-600/10 text-red-500 border border-red-500/30">
              {user.name?.charAt(0).toUpperCase() || 'D'}
            </div>
          )}
          {driver.isAvailable && (
             <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-[#080b10]" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-white truncate text-lg">{user.name}</h3>
            {driver.isFeatured && <Award className="w-4 h-4 text-red-500" />}
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  className={`w-3 h-3 ${i < Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} 
                />
              ))}
            </div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
              {rating.toFixed(1)} • {driver.totalRatings || 0} REVIEWS
            </span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
           <div className="flex items-center gap-2 mb-1">
             <Briefcase className="w-3 h-3 text-red-500" />
             <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Experience</span>
           </div>
           <p className="text-sm font-bold text-white">{driver.yearsExperience} Years</p>
        </div>
        <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
           <div className="flex items-center gap-2 mb-1">
             <ShieldCheck className="w-3 h-3 text-red-500" />
             <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">License</span>
           </div>
           <p className="text-sm font-bold text-white">{driver.licenseType}</p>
        </div>
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-xs font-medium text-slate-400">
        <div className="flex items-center gap-1.5 text-slate-500">
          <MapPin className="w-3.5 h-3.5" />
          {driver.baseLocation?.city}
        </div>
        <div className="text-red-500 font-bold tracking-tighter">
          {driver.totalTrips} Trips Completed
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Link
          to={`/drivers/${driver.id}`}
          className="flex-1 btn-secondary text-xs py-3 rounded-xl font-bold flex items-center justify-center group/btn"
        >
          Details
          <ChevronRight className="w-3 h-3 ml-1 group-hover/btn:translate-x-1 transition-transform" />
        </Link>
        {onBook && (
          <button
            onClick={() => onBook(driver)}
            className="flex-[1.5] btn-primary text-xs py-3 rounded-xl font-bold transition-all hover:scale-105 active:scale-95 shadow-lg shadow-red-600/20"
          >
            Book Now
          </button>
        )}
      </div>
    </motion.div>
  );
}
