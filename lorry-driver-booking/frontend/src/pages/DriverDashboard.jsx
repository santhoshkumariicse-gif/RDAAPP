import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { driverAPI, bookingAPI, authAPI } from '../services/api';
import toast from 'react-hot-toast';
import BookingCard from '../components/booking/BookingCard';
import WalletSection from '../components/wallet/WalletSection';
import {
  Star, Truck, Calendar, MapPin,
  BarChart3, User, Settings, Signal,
  Award, TrendingUp, IndianRupee
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';

const TABS = [
  { id: 'Bookings', icon: Calendar },
  { id: 'Analytics', icon: BarChart3 },
  { id: 'Wallet', icon: IndianRupee },
  { id: 'Live Tracking', icon: Signal },
  { id: 'Profile', icon: Settings }
];

export default function DriverDashboard() {
  const { user, profile, refreshProfile } = useAuth();
  const [tab, setTab] = useState('Bookings');
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Edit profile state
  const [profileForm, setProfileForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [trackingActive, setTrackingActive] = useState(false);
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [lastLocation, setLastLocation] = useState(null);
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const trackingIntervalRef = useRef(null);
  const trackingActiveRef = useRef(false);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    setUploadingAvatar(true);
    try {
      await authAPI.uploadAvatar(formData);
      await refreshProfile();
      toast.success('Avatar updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  useEffect(() => {
    if (profile) {
      setProfileForm({
        bio: profile.bio || '',
        yearsExperience: profile.yearsExperience || 0,
        baseLocation: profile.baseLocation || { city: '', country: 'India' },
      });
    }
  }, [profile]);

  useEffect(() => {
    fetchBookings();
  }, [statusFilter]);

  useEffect(() => {
    if (tab === 'Analytics') fetchAnalytics();
  }, [tab]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await driverAPI.getMyBookings(statusFilter ? { status: statusFilter } : {});
      setBookings(data.bookings || []);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const { data } = await driverAPI.getAnalytics();
      setAnalytics(data.analytics);
    } catch {
      toast.error('Failed to load analytics');
    }
  };

  const handleBookingAction = async (action, bookingId) => {
    try {
      if (action === 'confirm') await bookingAPI.confirm(bookingId);
      if (action === 'complete') await bookingAPI.complete(bookingId);
      if (action === 'cancel') {
        const reason = window.prompt('Reason for cancellation (optional):') || '';
        await bookingAPI.cancel(bookingId, reason);
      }
      toast.success('Booking updated!');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await driverAPI.updateProfile(profileForm);
      await refreshProfile();
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const routeChartData = analytics?.busiestRoutes?.map((r) => ({
    name: `${r._id.from} → ${r._id.to}`,
    trips: r.count,
  })) || [];

  // Mock revenue data for chart
  const revenueData = [
    { day: 'Mon', amount: 1200 },
    { day: 'Tue', amount: 2100 },
    { day: 'Wed', amount: 800 },
    { day: 'Thu', amount: 1600 },
    { day: 'Fri', amount: 2400 },
    { day: 'Sat', amount: 3200 },
    { day: 'Sun', amount: 1100 },
  ];

  const pushCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser');
      return false;
    }

    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 5000,
      });
    });

    const payload = {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      speedKmh: Number.isFinite(position.coords.speed) && position.coords.speed !== null
        ? Math.max(0, position.coords.speed * 3.6)
        : undefined,
      heading: Number.isFinite(position.coords.heading) ? position.coords.heading : undefined,
      accuracyMeters: Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : undefined,
    };

    await driverAPI.updateLiveLocation(payload);
    setLastLocation({ lat: payload.lat, lng: payload.lng });
    setLastSyncAt(new Date());
    return true;
  };

  const stopTracking = async (notify = true) => {
    if (trackingIntervalRef.current) {
      clearInterval(trackingIntervalRef.current);
      trackingIntervalRef.current = null;
    }
    setTrackingActive(false);
    try {
      await driverAPI.stopLiveLocation();
      if (notify) toast.success('Live tracking stopped');
    } catch {
      if (notify) toast.error('Unable to stop tracking on server');
    }
  };

  useEffect(() => {
    trackingActiveRef.current = trackingActive;
  }, [trackingActive]);

  const startTracking = async () => {
    setTrackingBusy(true);
    try {
      const ok = await pushCurrentLocation();
      if (!ok) return;

      setTrackingActive(true);
      toast.success('Live tracking started');

      trackingIntervalRef.current = setInterval(async () => {
        try {
          await pushCurrentLocation();
        } catch {
          // Keep silent in loop to avoid repeated toast spam.
        }
      }, 10000);
    } catch {
      toast.error('Location permission denied or unavailable');
    } finally {
      setTrackingBusy(false);
    }
  };

  useEffect(() => {
    return () => {
      if (trackingIntervalRef.current) {
        clearInterval(trackingIntervalRef.current);
        trackingIntervalRef.current = null;
      }
      if (trackingActiveRef.current) {
        driverAPI.stopLiveLocation().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Premium Header */}
      <div className="glass-panel p-8 rounded-[40px] mb-8 premium-border overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-10">
           <Truck className="w-32 h-32 text-red-500" />
        </div>
        
        <div className="flex flex-col md:flex-row items-center gap-8 relative z-10 text-center md:text-left">
          <div className="relative">
            {user?.avatar ? (
              <img 
                src={user.avatar} 
                alt={user.name} 
                className="w-24 h-24 rounded-3xl object-cover shadow-2xl ring-4 ring-red-500/10"
              />
            ) : (
              <div className="w-24 h-24 rounded-3xl font-black text-4xl flex items-center justify-center bg-gradient-to-br from-red-600/20 to-rose-600/10 text-red-500 border border-red-500/30">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            )}
            <div className={`absolute -bottom-2 -right-2 w-6 h-6 rounded-full border-4 border-[#080b10] ${trackingActive ? 'bg-green-500 animate-pulse' : 'bg-slate-700'}`} />
          </div>
          
          <div className="flex-1">
            <h1 className="text-3xl font-black text-white tracking-tight mb-2 uppercase italic">{user?.name}</h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-4 text-xs font-bold uppercase tracking-widest text-slate-500">
               <span className="flex items-center gap-1.5"><Award className="w-4 h-4 text-red-500" /> {profile?.licenseType} PRO</span>
               <span className="flex items-center gap-1.5"><Star className="w-4 h-4 text-amber-500 fill-amber-500" /> {(profile?.averageRating || 0).toFixed(1)} RATING</span>
               <span className="flex items-center gap-1.5 text-red-500"><TrendingUp className="w-4 h-4" /> {profile?.totalTrips || 0} COMPLETED TRIPS</span>
            </div>
          </div>

          <div className="flex gap-4">
             <button onClick={() => setTab('Wallet')} className="btn-secondary px-6 py-3 rounded-2xl flex items-center gap-2">
                <IndianRupee className="w-4 h-4" /> Wallet
             </button>
             <button onClick={() => setTab('Profile')} className="btn-primary px-6 py-3 rounded-2xl flex items-center gap-2">
                <Settings className="w-4 h-4" /> Settings
             </button>
          </div>
        </div>
      </div>

      {/* Modern Tabs */}
      <div className="flex mb-12 gap-4 overflow-x-auto pb-2 no-scrollbar">
        {TABS.map(({ id, icon: Icon }) => (
          <button 
            key={id} 
            onClick={() => setTab(id)}
            className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all ${tab === id ? 'bg-red-600 text-white shadow-xl shadow-red-600/20' : 'bg-white/5 text-slate-500 hover:bg-white/10'}`}
          >
            <Icon className="w-4 h-4" />
            {id}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -20, opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Bookings tab */}
          {tab === 'Bookings' && (
            <div>
              <div className="flex gap-2 mb-8 flex-wrap">
                {['', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((s) => (
                  <button key={s} onClick={() => setStatusFilter(s)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-tighter transition-all italic border ${statusFilter === s ? 'bg-red-500 border-red-500 text-white' : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/20'}`}>
                    {s || 'All Activity'}
                  </button>
                ))}
              </div>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                   <div className="spinner h-10 w-10 border-4 border-red-500/20 border-t-red-500" />
                   <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Syncing your schedule...</p>
                </div>
              ) : bookings.length === 0 ? (
                <div className="text-center py-32 glass-panel rounded-[40px] border-dashed border-white/5">
                  <Calendar className="w-16 h-16 mx-auto mb-6 text-slate-600 opacity-20" />
                  <p className="text-xl font-bold text-white mb-2 uppercase">No Assignments Found</p>
                  <p className="text-slate-500 text-sm">Stay active on the marketplace to receive new booking requests.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {bookings.map((b) => (
                    <BookingCard key={b.id} booking={b} viewer="driver" onAction={handleBookingAction} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Analytics tab */}
          {tab === 'Analytics' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                 {[
                   { label: 'Total Earnings', value: `₹${(profile?.totalTrips * 4500 || 0).toLocaleString()}`, icon: TrendingUp },
                   { label: 'Active Jobs', value: analytics?.upcomingBookings || 0, icon: Calendar },
                   { label: 'Efficiency', value: '98%', icon: Award },
                   { label: 'Network Reach', value: analytics?.busiestRoutes?.length || 0, icon: MapPin },
                 ].map((stat) => (
                   <div key={stat.label} className="glass-panel p-6 rounded-3xl premium-border">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 rounded-xl bg-red-500/10">
                           <stat.icon className="w-4 h-4 text-red-500" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{stat.label}</span>
                      </div>
                      <p className="text-2xl font-black text-white italic tracking-tighter">{stat.value}</p>
                   </div>
                 ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="glass-panel p-8 rounded-[40px] premium-border">
                  <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-500 mb-8">Weekly Revenue Profile</h3>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData}>
                        <defs>
                          <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#e0003a" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#e0003a" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10, fontWeight: 900}} dy={15} />
                        <YAxis hide />
                        <Tooltip 
                          contentStyle={{background: '#080b10', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', fontSize: '12px'}}
                          itemStyle={{color: '#e0003a', fontWeight: 'bold'}}
                        />
                        <Area type="monotone" dataKey="amount" stroke="#e0003a" strokeWidth={4} fillOpacity={1} fill="url(#colorRev)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass-panel p-8 rounded-[40px] premium-border">
                   <h3 className="text-sm font-black uppercase tracking-[0.2em] text-red-500 mb-8">Top Operational Routes</h3>
                   {routeChartData.length > 0 ? (
                     <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={routeChartData} layout="vertical">
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#fff', fontSize: 10, fontWeight: 700}} width={120} />
                            <Tooltip 
                              cursor={{fill: 'rgba(255,255,255,0.03)'}}
                              contentStyle={{background: '#0a0d14', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px'}}
                            />
                            <Bar dataKey="trips" fill="#e0003a" radius={[0, 4, 4, 0]} barSize={20} />
                          </BarChart>
                        </ResponsiveContainer>
                     </div>
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center py-12">
                        <MapPin className="w-12 h-12 text-slate-700 mb-4 opacity-20" />
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Complete trips to unlock route data</p>
                     </div>
                   )}
                </div>
              </div>
            </div>
          )}

          {tab === 'Wallet' && <WalletSection />}

          {tab === 'Live Tracking' && (
            <div className="max-w-2xl space-y-6">
               <div className="glass-panel p-8 rounded-[40px] premium-border">
                  <div className="flex items-center gap-4 mb-8">
                     <div className={`p-4 rounded-2xl ${trackingActive ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                        <Signal className={`w-8 h-8 ${trackingActive ? 'text-green-500' : 'text-red-500'}`} />
                     </div>
                     <div>
                        <h2 className="text-xl font-bold text-white uppercase italic tracking-tight">Active Tracking Link</h2>
                        <p className="text-slate-500 text-xs font-bold uppercase tracking-widest mt-1">
                           {trackingActive ? 'System is actively pushing GPS metadata' : 'System is currently offline'}
                        </p>
                     </div>
                  </div>

                  <div className="space-y-6">
                    <p className="text-slate-400 text-sm leading-relaxed">
                       Secure, real-time location sharing is encrypted and only visible to the lorry owner during active bookings.
                    </p>

                    <div className="flex gap-4">
                       {!trackingActive ? (
                         <button onClick={startTracking} disabled={trackingBusy} className="btn-primary px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs">
                            {trackingBusy ? 'Initializing...' : 'Go Online Now'}
                         </button>
                       ) : (
                         <button onClick={() => stopTracking(true)} className="btn-secondary px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs border-red-500/50">
                            Stop Sharing
                         </button>
                       )}
                    </div>

                    {lastSyncAt && (
                       <div className="pt-6 border-t border-white/5 flex flex-col gap-2">
                          <div className="flex items-center justify-between">
                             <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Live Status Sync</span>
                             <span className="text-[10px] font-black uppercase tracking-widest text-green-500">Healthy • {lastSyncAt.toLocaleTimeString()}</span>
                          </div>
                          {lastLocation && (
                             <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span>Co-ordinates</span>
                                <span className="font-mono">{lastLocation.lat.toFixed(6)}, {lastLocation.lng.toFixed(6)}</span>
                             </div>
                          )}
                       </div>
                    )}
                  </div>
               </div>

               <div className="glass-panel p-6 rounded-[32px] premium-border bg-white/5">
                  <div className="flex items-center gap-3 text-red-500">
                     <Settings className="w-4 h-4" />
                     <span className="text-[10px] font-black uppercase tracking-widest italic">Compliance Note</span>
                  </div>
                  <p className="mt-2 text-[10px] text-slate-500 uppercase tracking-wide leading-relaxed">
                     By enabling tracking, you agree to share high-precision GPS data. Data is purged 24h after booking completion.
                  </p>
               </div>
            </div>
          )}

          {tab === 'Profile' && (
            <div className="max-w-xl">
              <form onSubmit={handleSaveProfile} className="glass-panel p-8 rounded-[40px] premium-border space-y-8">
                <div className="flex items-center justify-between mb-2">
                   <h2 className="text-xl font-black text-white italic tracking-tight uppercase">Edit Driver Info</h2>
                   <User className="w-6 h-6 text-red-500 opacity-20" />
                </div>
                
                <div className="relative group w-24 h-24 mx-auto md:mx-0">
                   {user?.avatar ? (
                     <img src={user.avatar} className="w-24 h-24 rounded-3xl object-cover ring-2 ring-white/5" alt="Avatar" />
                   ) : (
                     <div className="w-24 h-24 rounded-3xl bg-white/5 flex items-center justify-center border border-white/5 text-2xl font-black">{user?.name?.charAt(0)}</div>
                   )}
                   <label className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <Settings className="w-6 h-6 text-white" />
                      <input type="file" className="hidden" onChange={handleAvatarUpload} />
                   </label>
                   {uploadingAvatar && <div className="absolute inset-0 bg-black/80 flex items-center justify-center rounded-3xl"><div className="spinner h-5 w-5 border-2" /></div>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div>
                     <label className="label uppercase italic text-[10px] tracking-widest mb-2 block">City Hub</label>
                     <input className="input" value={profileForm?.baseLocation.city}
                       onChange={(e) => setProfileForm({ ...profileForm, baseLocation: { ...profileForm.baseLocation, city: e.target.value } })} />
                   </div>
                   <div>
                     <label className="label uppercase italic text-[10px] tracking-widest mb-2 block">Experience (Yrs)</label>
                     <input type="number" className="input" value={profileForm?.yearsExperience}
                       onChange={(e) => setProfileForm({ ...profileForm, yearsExperience: Number(e.target.value) })} />
                   </div>
                </div>

                <div>
                   <label className="label uppercase italic text-[10px] tracking-widest mb-2 block">Professional Bio</label>
                   <textarea rows={4} className="input resize-none" value={profileForm?.bio}
                     onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} />
                </div>

                <button type="submit" disabled={saving} className="btn-primary w-full py-4 rounded-2xl font-black uppercase tracking-widest text-xs">
                   {saving ? 'Saving System Logic...' : 'Commit Changes'}
                </button>
              </form>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

