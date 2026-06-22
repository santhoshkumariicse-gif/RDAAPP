import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { ownerAPI, bookingAPI, driverAPI, authAPI } from '../services/api';
import toast from 'react-hot-toast';
import BookingCard from '../components/booking/BookingCard';
import DriverCard from '../components/driver/DriverCard';
import WalletSection from '../components/wallet/WalletSection';
import {
  TruckIcon, CalendarDaysIcon, BanknotesIcon,
  PlusIcon, ChartBarIcon, XMarkIcon, MapPinIcon,
} from '@heroicons/react/24/outline';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';

const LICENSE_TYPES = ['HGMV', 'MGV', 'Trailer', 'CEV', 'HazMat'];
const LORRY_TYPES = ['Flatbed', 'Curtainsider', 'Box', 'Tipper', 'Tanker', 'Refrigerated', 'Low Loader'];
const GOODS_TYPES = ['General Cargo', 'Hazardous Materials', 'Perishables / Refrigerated', 'Bulk / Aggregate', 'Machinery & Equipment', 'Furniture & Removals', 'Automotive Parts', 'Construction Materials', 'Livestock', 'Other'];
const RADIUS_OPTIONS = [10, 25, 50];
const TABS = ['Bookings', 'My Lorries', 'Find Drivers', 'Analytics', 'Live Tracking', 'Profile'];

export default function OwnerDashboard() {
  const { user, profile, refreshProfile } = useAuth();
  const [tab, setTab] = useState('Bookings');
  const [bookings, setBookings] = useState([]);
  const [lorries, setLorries] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);

  const fileInputRef = useRef(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // New lorry form
  const [showLorryForm, setShowLorryForm] = useState(false);
  const [lorryForm, setLorryForm] = useState({
    registrationNumber: '', make: '', model: '', year: new Date().getFullYear(),
    type: 'Flatbed', requiredLicense: 'HGMV', maxLoadTons: 10,
  });
  const [lorryLoading, setLorryLoading] = useState(false);

  // Book driver modal
  const [bookingTarget, setBookingTarget] = useState(null);

  // Post Load form
  const [showPostLoadForm, setShowPostLoadForm] = useState(false);
  const [postLoadForm, setPostLoadForm] = useState({ goodsType: 'General Cargo', from: '', to: '', pay: '', radiusKm: 25 });
  const [postLoadLoading, setPostLoadLoading] = useState(false);
  const [postedLoads, setPostedLoads] = useState([]);
  const [bookingForm, setBookingForm] = useState({
    lorryId: '', startDate: '', endDate: '',
    pickupLocation: { address: '', city: '' },
    dropoffLocation: { address: '', city: '' },
    agreedRate: 15000, // pence
  });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [trackedDrivers, setTrackedDrivers] = useState([]);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [selectedTrackingId, setSelectedTrackingId] = useState(null);

  useEffect(() => {
    if (tab === 'Bookings') fetchBookings();
    if (tab === 'My Lorries') fetchLorries();
    if (tab === 'Find Drivers') fetchDrivers();
    if (tab === 'Analytics') fetchAnalytics();
    if (tab === 'Live Tracking') fetchLiveTracking();
  }, [tab, statusFilter]);

  useEffect(() => {
    fetchLorries();
    fetchBookings();
  }, []);

  useEffect(() => {
    if (tab !== 'Live Tracking') return undefined;

    const timer = setInterval(() => {
      fetchLiveTracking(false);
    }, 10000);

    return () => clearInterval(timer);
  }, [tab]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await ownerAPI.getMyBookings(statusFilter ? { status: statusFilter } : {});
      setBookings(data.bookings || []);
    } catch { toast.error('Failed to load bookings'); }
    finally { setLoading(false); }
  };

  const fetchLorries = async () => {
    setLoading(true);
    try {
      const { data } = await ownerAPI.getLorries();
      setLorries(data.lorries || []);
    } catch { toast.error('Failed to load lorries'); }
    finally { setLoading(false); }
  };

  const fetchDrivers = async () => {
    setLoading(true);
    try {
      const { data } = await driverAPI.search({ limit: 20 });
      setDrivers(data.drivers || []);
    } catch { toast.error('Failed to load drivers'); }
    finally { setLoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      const { data } = await ownerAPI.getAnalytics();
      setAnalytics(data.analytics);
    } catch { toast.error('Failed to load analytics'); }
  };

  const fetchLiveTracking = async (withLoader = true) => {
    if (withLoader) setTrackingLoading(true);
    try {
      const { data } = await ownerAPI.getLiveTracking();
      const nextTracked = data.trackedDrivers || [];
      setTrackedDrivers(nextTracked);

      if (nextTracked.length > 0) {
        const currentStillExists = nextTracked.some((item) => item.bookingId === selectedTrackingId);
        if (!currentStillExists) setSelectedTrackingId(nextTracked[0].bookingId);
      } else {
        setSelectedTrackingId(null);
      }
    } catch {
      if (withLoader) toast.error('Failed to load live tracking');
    } finally {
      if (withLoader) setTrackingLoading(false);
    }
  };

  const selectedTracking = trackedDrivers.find((item) => item.bookingId === selectedTrackingId) || trackedDrivers[0] || null;

  const getOsmEmbedUrl = (lat, lng) => {
    const delta = 0.02;
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].join('%2C');
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  };

  const handleAddLorry = async (e) => {
    e.preventDefault();
    setLorryLoading(true);
    try {
      await ownerAPI.addLorry(lorryForm);
      toast.success('Lorry added!');
      setShowLorryForm(false);
      setLorryForm({ registrationNumber: '', make: '', model: '', year: new Date().getFullYear(), type: 'Flatbed', requiredLicense: 'HGMV', maxLoadTons: 10 });
      fetchLorries();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add lorry');
    } finally {
      setLorryLoading(false);
    }
  };

  const handleDeleteLorry = async (id) => {
    if (!window.confirm('Remove this lorry?')) return;
    try {
      await ownerAPI.deleteLorry(id);
      toast.success('Lorry removed');
      fetchLorries();
    } catch { toast.error('Failed to remove lorry'); }
  };

  const handleBookDriver = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    try {
      await bookingAPI.create({ driverId: bookingTarget._id, ...bookingForm });
      toast.success('Booking request sent!');
      setBookingTarget(null);
      setTab('Bookings');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  const getCurrentCoordinates = () => new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => resolve(null),
      {
        enableHighAccuracy: false,
        timeout: 4000,
        maximumAge: 5 * 60 * 1000,
      }
    );
  });

  const handlePostLoad = async (e) => {
    e.preventDefault();
    setPostLoadLoading(true);
    try {
      const ownerCoordinates = await getCurrentCoordinates();
      const payload = {
        ...postLoadForm,
        radiusKm: Number(postLoadForm.radiusKm) || 25,
      };

      if (ownerCoordinates) {
        payload.ownerCoordinates = ownerCoordinates;
      }

      const { data } = await ownerAPI.postLoad(payload);
      const posted = data?.postedLoad;

      setPostedLoads((prev) => [
        {
          id: posted?.id || Date.now(),
          goodsType: posted?.goodsType || postLoadForm.goodsType,
          from: posted?.from || postLoadForm.from,
          to: posted?.to || postLoadForm.to,
          pay: posted?.pay || postLoadForm.pay,
          postedAt: posted?.postedAt
            ? new Date(posted.postedAt).toLocaleString()
            : new Date().toLocaleString(),
        },
        ...prev,
      ]);

      const notifiedCount = Number(data?.notifiedDrivers || 0);
      const activeRadius = Number(data?.radiusKm || 25);
      toast.success(`Load posted. ${notifiedCount} nearby driver${notifiedCount === 1 ? '' : 's'} notified within ${activeRadius} km.`);
      setShowPostLoadForm(false);
      setPostLoadForm({ goodsType: 'General Cargo', from: '', to: '', pay: '', radiusKm: 25 });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post load');
    } finally {
      setPostLoadLoading(false);
    }
  };

  const handleCancelBooking = async (action, bookingId) => {    if (action !== 'cancel') return;
    const reason = window.prompt('Reason for cancellation (optional):') || '';
    try {
      await bookingAPI.cancel(bookingId, reason);
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    const formData = new FormData();
    formData.append('avatar', file);

    setUploadingAvatar(true);
    try {
      await authAPI.uploadAvatar(formData);
      await refreshProfile();
      toast.success('Avatar updated successfully!');
    } catch {
      toast.error('Failed to update avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const spendData = analytics?.spendByMonth?.map((m) => ({
    name: `${m._id.year}/${String(m._id.month).padStart(2, '0')}`,
    spend: (m.totalSpend / 100).toFixed(2),
    bookings: m.count,
  })).reverse() || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
        <div className="flex items-center gap-4">
          <div 
            className="relative cursor-pointer group flex-shrink-0"
            onClick={() => !uploadingAvatar && fileInputRef.current?.click()}
          >
            {user?.avatar ? (
               <img 
                 src={user.avatar} 
                 alt={user.name} 
                 className={`w-16 h-16 rounded-full object-cover shadow-lg transition-opacity ${uploadingAvatar ? 'opacity-50' : 'group-hover:opacity-75'}`}
                 style={{ border: '2px solid rgba(255,60,80,0.5)' }}
               />
            ) : (
              <div className={`w-16 h-16 rounded-full font-bold text-2xl flex items-center justify-center transition-opacity ${uploadingAvatar ? 'opacity-50' : 'group-hover:opacity-75'}`} style={{ background: 'rgba(168,0,40,0.25)', color: '#ff8099', border: '2px solid rgba(255,60,80,0.3)' }}>
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            )}
            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleAvatarUpload} />
            {uploadingAvatar && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="spinner h-5 w-5 border-2 border-t-red-500 rounded-full animate-spin"></div>
              </div>
            )}
            <div className="absolute -bottom-2 -right-2 bg-red-900 border border-red-500 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <PlusIcon className="w-3 h-3 text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: '#fff' }}>{profile?.companyName || user?.name}</h1>
            <p className="text-sm" style={{ color: 'rgba(255,220,228,0.7)' }}>{profile?.address?.city || ''} · {profile?.totalBookings || 0} bookings</p>
          </div>
        </div>
        <button
          onClick={() => setShowPostLoadForm(true)}
          className="btn-primary flex items-center gap-2 px-5 py-2.5"
        >
          <PlusIcon className="w-4 h-4" /> Post Load
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'My Lorries', value: lorries.length, icon: TruckIcon, color: '#ff6080' },
          { label: 'Total Bookings', value: bookings.length, icon: CalendarDaysIcon, color: '#d4a0ff' },
          { label: 'Pending', value: bookings.filter((b) => b.status === 'pending').length, icon: CalendarDaysIcon, color: '#ffd580' },
          { label: 'Completed', value: bookings.filter((b) => b.status === 'completed').length, icon: BanknotesIcon, color: '#80ffbe' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card flex items-center gap-3">
            <Icon className="w-8 h-8 flex-shrink-0" style={{ color }} />
            <div>
              <p className="text-xs" style={{ color: 'rgba(255,200,215,0.6)' }}>{label}</p>
              <p className="font-bold" style={{ color: '#fff' }}>{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex mb-6 gap-1 overflow-x-auto" style={{ borderBottom: '1px solid rgba(255,60,80,0.18)' }}>
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={tab === t ? 'tab-btn-active' : 'tab-btn-inactive'}>
            {t}
          </button>
        ))}
      </div>

      {/* Bookings tab */}
      {tab === 'Bookings' && (
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            {['', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((s) => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={statusFilter === s ? 'chip-active' : 'chip-inactive'}>
                {s || 'All'}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="flex justify-center py-12"><div className="spinner h-8 w-8" /></div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-16" style={{ color: 'rgba(255,180,195,0.5)' }}>
              <CalendarDaysIcon className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>No bookings found</p>
              <button onClick={() => setTab('Find Drivers')} className="btn-primary mt-4 text-sm">Find a Driver</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {bookings.map((b) => (
                <BookingCard key={b._id} booking={b} viewer="owner" onAction={handleCancelBooking} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* My Lorries tab */}
      {tab === 'My Lorries' && (
        <div>
          <button onClick={() => setShowLorryForm(true)} className="btn-primary mb-6 flex items-center gap-2">
            <PlusIcon className="w-4 h-4" /> Add Lorry
          </button>

          {showLorryForm && (
            <div className="card mb-6 max-w-xl" style={{ borderColor: 'rgba(255,60,80,0.3)' }}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold" style={{ color: '#fff' }}>Add New Lorry</h3>
                <button onClick={() => setShowLorryForm(false)}><XMarkIcon className="w-5 h-5" style={{ color: 'rgba(255,200,215,0.6)' }} /></button>
              </div>
              <form onSubmit={handleAddLorry} className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label">Registration Number</label>
                  <input className="input uppercase" value={lorryForm.registrationNumber}
                    onChange={(e) => setLorryForm({ ...lorryForm, registrationNumber: e.target.value.toUpperCase() })} required />
                </div>
                <div>
                  <label className="label">Make</label>
                  <input className="input" placeholder="e.g. Volvo" value={lorryForm.make}
                    onChange={(e) => setLorryForm({ ...lorryForm, make: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Model</label>
                  <input className="input" placeholder="e.g. FH16" value={lorryForm.model}
                    onChange={(e) => setLorryForm({ ...lorryForm, model: e.target.value })} required />
                </div>
                <div>
                  <label className="label">Year</label>
                  <input type="number" className="input" value={lorryForm.year}
                    onChange={(e) => setLorryForm({ ...lorryForm, year: Number(e.target.value) })} required />
                </div>
                <div>
                  <label className="label">Max Load (tons)</label>
                  <input type="number" className="input" value={lorryForm.maxLoadTons}
                    onChange={(e) => setLorryForm({ ...lorryForm, maxLoadTons: Number(e.target.value) })} required />
                </div>
                <div>
                  <label className="label">Lorry Type</label>
                  <select className="input" value={lorryForm.type}
                    onChange={(e) => setLorryForm({ ...lorryForm, type: e.target.value })}>
                    {LORRY_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Required License</label>
                  <select className="input" value={lorryForm.requiredLicense}
                    onChange={(e) => setLorryForm({ ...lorryForm, requiredLicense: e.target.value })}>
                    {LICENSE_TYPES.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div className="col-span-2 flex gap-2">
                  <button type="button" onClick={() => setShowLorryForm(false)} className="btn-secondary flex-1">Cancel</button>
                  <button type="submit" disabled={lorryLoading} className="btn-primary flex-1">{lorryLoading ? 'Saving…' : 'Add Lorry'}</button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-12"><div className="spinner h-8 w-8" /></div>
          ) : lorries.length === 0 ? (
            <div className="text-center py-16" style={{ color: 'rgba(255,180,195,0.5)' }}>
              <TruckIcon className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>No lorries registered yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {lorries.map((lorry) => (
                <div key={lorry._id} className="card">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold" style={{ color: '#fff' }}>{lorry.make} {lorry.model}</h3>
                      <p className="text-xs font-mono" style={{ color: 'rgba(255,180,195,0.5)' }}>{lorry.registrationNumber}</p>
                    </div>
                    <span className="text-xs font-medium px-2 py-0.5 rounded" style={{ background: 'rgba(168,0,40,0.2)', color: '#ff8099', border: '1px solid rgba(255,60,80,0.25)' }}>{lorry.type}</span>
                  </div>
                  <div className="text-sm space-y-1 mb-4" style={{ color: 'rgba(255,220,228,0.7)' }}>
                    <p>Year: {lorry.year} · Max Load: {lorry.maxLoadTons}t</p>
                    <p>Requires: <span className="font-medium" style={{ color: '#fff' }}>{lorry.requiredLicense}</span></p>
                  </div>
                  <button onClick={() => handleDeleteLorry(lorry._id)} className="text-xs hover:underline" style={{ color: '#ff6080' }}>Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Find Drivers tab */}
      {tab === 'Find Drivers' && (
        <div>
          {loading ? (
            <div className="flex justify-center py-12"><div className="spinner h-8 w-8" /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {drivers.map((d) => (
                <DriverCard key={d._id} driver={d} onBook={(driver) => { setBookingTarget(driver); setBookingForm({ ...bookingForm, lorryId: lorries[0]?._id || '' }); }} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Analytics tab */}
      {tab === 'Analytics' && (
        <div className="space-y-6">
          {analytics ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Total Bookings', value: analytics.totalBookings },
                  { label: 'Completed', value: analytics.completedBookings },
                  { label: 'Pending', value: analytics.pendingBookings },
                ].map(({ label, value }) => (
                  <div key={label} className="card text-center">
                    <p className="text-2xl font-bold" style={{ color: '#ff6080' }}>{value}</p>
                    <p className="text-xs mt-1" style={{ color: 'rgba(255,200,215,0.6)' }}>{label}</p>
                  </div>
                ))}
              </div>
              {spendData.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: '#fff' }}>
                    <ChartBarIcon className="w-5 h-5" style={{ color: '#ff6080' }} /> Spend by Month (₹)
                  </h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={spendData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,60,80,0.12)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} />
                      <Tooltip contentStyle={{ background: 'rgba(12,0,5,0.9)', border: '1px solid rgba(255,60,80,0.3)', color: '#fff' }} formatter={(v) => [`₹${v}`, 'Spend']} />
                      <Bar dataKey="spend" fill="#c8002a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          ) : (
            <div className="flex justify-center py-12"><div className="spinner h-8 w-8" /></div>
          )}
        </div>
      )}

      {/* Live Tracking tab */}
      {tab === 'Live Tracking' && (
        <div className="space-y-5">
          <div className="card">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="font-semibold flex items-center gap-2" style={{ color: '#fff' }}>
                <MapPinIcon className="w-5 h-5" style={{ color: '#ff6080' }} />
                Driver Live Tracking
              </h3>
              <button className="btn-secondary text-sm" onClick={() => fetchLiveTracking(true)}>
                Refresh
              </button>
            </div>
            <p className="text-sm" style={{ color: 'rgba(255,220,228,0.72)' }}>
              Showing drivers from your confirmed and in_progress bookings. Data auto-refreshes every 10 seconds.
            </p>
          </div>

          {trackingLoading ? (
            <div className="flex justify-center py-12"><div className="spinner h-8 w-8" /></div>
          ) : trackedDrivers.length === 0 ? (
            <div className="card text-center py-12" style={{ color: 'rgba(255,180,195,0.55)' }}>
              <MapPinIcon className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>No active live locations yet.</p>
              <p className="text-xs mt-2">Drivers must enable Live Tracking from their dashboard.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="card lg:col-span-1 space-y-2 max-h-[520px] overflow-y-auto">
                {trackedDrivers.map((item) => (
                  <button
                    key={item.bookingId}
                    onClick={() => setSelectedTrackingId(item.bookingId)}
                    className="w-full text-left rounded-xl p-3 border transition"
                    style={{
                      borderColor: item.bookingId === selectedTracking?.bookingId
                        ? 'rgba(255,60,80,0.6)'
                        : 'rgba(255,60,80,0.2)',
                      background: item.bookingId === selectedTracking?.bookingId
                        ? 'rgba(168,0,40,0.2)'
                        : 'rgba(255,255,255,0.03)',
                    }}
                  >
                    <p className="font-semibold" style={{ color: '#fff' }}>{item.driver?.name || 'Driver'}</p>
                    <p className="text-xs" style={{ color: 'rgba(255,220,228,0.65)' }}>
                      {item.route?.from} → {item.route?.to}
                    </p>
                    <p className="text-xs mt-1" style={{ color: item.isStale ? '#ffd580' : '#80ffbe' }}>
                      {item.isStale ? 'Signal stale' : 'Live signal'}
                    </p>
                  </button>
                ))}
              </div>

              <div className="card lg:col-span-2">
                {selectedTracking && (
                  <>
                    <div className="mb-3">
                      <h4 className="font-semibold" style={{ color: '#fff' }}>{selectedTracking.driver?.name}</h4>
                      <p className="text-sm" style={{ color: 'rgba(255,220,228,0.7)' }}>
                        {selectedTracking.route?.from} → {selectedTracking.route?.to} · {selectedTracking.lorry?.registrationNumber || 'Lorry'}
                      </p>
                      <p className="text-xs mt-1" style={{ color: 'rgba(255,200,215,0.6)' }}>
                        Lat/Lng: {Number(selectedTracking.location?.lat).toFixed(5)}, {Number(selectedTracking.location?.lng).toFixed(5)}
                      </p>
                    </div>

                    <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'rgba(255,60,80,0.2)' }}>
                      <iframe
                        title="driver-live-map"
                        src={getOsmEmbedUrl(selectedTracking.location.lat, selectedTracking.location.lng)}
                        style={{ width: '100%', height: '340px', border: 0 }}
                        loading="lazy"
                      />
                    </div>

                    <div className="mt-3 text-xs" style={{ color: 'rgba(255,220,228,0.65)' }}>
                      Last update age: {selectedTracking.lastUpdateAgeSeconds ?? '—'} sec
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Profile tab */}
      {tab === 'Profile' && (
        <div className="max-w-xl space-y-4">
          <div className="card space-y-3">
            <h2 className="font-semibold" style={{ color: '#fff' }}>Account Info</h2>
            <div className="text-sm space-y-1.5" style={{ color: 'rgba(255,220,228,0.75)' }}>
              <p><span className="font-medium" style={{ color: 'rgba(255,180,190,0.6)' }}>Name:</span> {user?.name}</p>
              <p><span className="font-medium" style={{ color: 'rgba(255,180,190,0.6)' }}>Email:</span> {user?.email}</p>
              {user?.phone && <p><span className="font-medium" style={{ color: 'rgba(255,180,190,0.6)' }}>Phone:</span> {user.phone}</p>}
              {profile?.companyName && <p><span className="font-medium" style={{ color: 'rgba(255,180,190,0.6)' }}>Company:</span> {profile.companyName}</p>}
              {profile?.address?.city && <p><span className="font-medium" style={{ color: 'rgba(255,180,190,0.6)' }}>City:</span> {profile.address.city}</p>}
            </div>
          </div>
          <WalletSection />
        </div>
      )}

      {/* Post Load Modal */}
      {showPostLoadForm && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-full max-w-md rounded-2xl p-7" style={{ background: 'rgba(12,0,5,0.92)', border: '1px solid rgba(255,60,80,0.3)', backdropFilter: 'blur(18px)' }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold" style={{ color: '#fff' }}>Post a Load</h2>
              <button onClick={() => setShowPostLoadForm(false)}><XMarkIcon className="w-5 h-5" style={{ color: 'rgba(255,220,228,0.6)' }} /></button>
            </div>
            <form onSubmit={handlePostLoad} className="space-y-4">
              <div>
                <label className="label">Type of Goods</label>
                <select
                  className="input"
                  style={{ background: 'rgba(20,0,8,0.95)', color: '#fff', borderColor: 'rgba(255,100,120,0.45)' }}
                  value={postLoadForm.goodsType}
                  onChange={(e) => setPostLoadForm({ ...postLoadForm, goodsType: e.target.value })}>
                  {GOODS_TYPES.map((g) => (
                    <option key={g} style={{ background: '#1a0008', color: '#fff' }}>{g}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Starting Place</label>
                <input className="input" placeholder="e.g. Hyderabad" value={postLoadForm.from}
                  onChange={(e) => setPostLoadForm({ ...postLoadForm, from: e.target.value })} required />
              </div>
              <div>
                <label className="label">Destination</label>
                <input className="input" placeholder="e.g. Pune" value={postLoadForm.to}
                  onChange={(e) => setPostLoadForm({ ...postLoadForm, to: e.target.value })} required />
              </div>
              <div>
                <label className="label">Notify Radius</label>
                <select
                  className="input"
                  style={{ background: 'rgba(20,0,8,0.95)', color: '#fff', borderColor: 'rgba(255,100,120,0.45)' }}
                  value={postLoadForm.radiusKm}
                  onChange={(e) => setPostLoadForm({ ...postLoadForm, radiusKm: Number(e.target.value) })}
                >
                  {RADIUS_OPTIONS.map((radius) => (
                    <option key={radius} value={radius} style={{ background: '#1a0008', color: '#fff' }}>{radius} km</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Pay (₹)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium" style={{ color: 'rgba(255,220,228,0.7)' }}>₹</span>
                  <input type="number" min="1" step="0.01" className="input pl-7" placeholder="0.00"
                    value={postLoadForm.pay}
                    onChange={(e) => setPostLoadForm({ ...postLoadForm, pay: e.target.value })} required />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowPostLoadForm(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={postLoadLoading} className="btn-primary flex-1">
                  {postLoadLoading ? 'Posting…' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Posted Loads (shown below tabs when any exist) */}
      {postedLoads.length > 0 && tab === 'Bookings' && (
        <div className="mb-6">
          <h3 className="font-semibold mb-3" style={{ color: '#fff' }}>Posted Loads</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {postedLoads.map((load) => (
              <div key={load.id} className="card" style={{ padding: '1rem' }}>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: 'rgba(168,0,40,0.25)', color: '#ff8099', border: '1px solid rgba(255,60,80,0.3)' }}>{load.goodsType}</span>
                  <span className="text-sm font-bold" style={{ color: '#80ffbe' }}>₹{Number(load.pay).toLocaleString()}</span>
                </div>
                <p className="text-sm font-medium" style={{ color: '#fff' }}>{load.from} → {load.to}</p>
                <p className="text-xs mt-1" style={{ color: 'rgba(255,220,228,0.5)' }}>Posted {load.postedAt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Book Driver Modal */}
      {bookingTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" style={{ background: 'rgba(12,0,5,0.92)', border: '1px solid rgba(255,60,80,0.3)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}>
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold" style={{ color: '#fff' }}>Book {bookingTarget.user?.name}</h2>
              <button onClick={() => setBookingTarget(null)}><XMarkIcon className="w-5 h-5" style={{ color: 'rgba(255,200,215,0.6)' }} /></button>
            </div>
            <form onSubmit={handleBookDriver} className="space-y-4">
              <div>
                <label className="label">Select Lorry</label>
                <select className="input" value={bookingForm.lorryId}
                  onChange={(e) => setBookingForm({ ...bookingForm, lorryId: e.target.value })} required>
                  <option value="">Choose lorry…</option>
                  {lorries.map((l) => <option key={l._id} value={l._id}>{l.make} {l.model} ({l.registrationNumber})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Start Date</label>
                  <input type="date" className="input" value={bookingForm.startDate}
                    onChange={(e) => setBookingForm({ ...bookingForm, startDate: e.target.value })} required />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input type="date" className="input" value={bookingForm.endDate}
                    onChange={(e) => setBookingForm({ ...bookingForm, endDate: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="label">Pickup City</label>
                <input className="input" placeholder="e.g. Ahmedabad" value={bookingForm.pickupLocation.city}
                  onChange={(e) => setBookingForm({ ...bookingForm, pickupLocation: { ...bookingForm.pickupLocation, city: e.target.value, address: e.target.value } })} required />
              </div>
              <div>
                <label className="label">Dropoff City</label>
                <input className="input" placeholder="e.g. Jaipur" value={bookingForm.dropoffLocation.city}
                  onChange={(e) => setBookingForm({ ...bookingForm, dropoffLocation: { ...bookingForm.dropoffLocation, city: e.target.value, address: e.target.value } })} required />
              </div>
              <div>
                <label className="label">Daily Rate (₹)</label>
                <input type="number" min="1" className="input"
                  value={(bookingForm.agreedRate / 100).toFixed(0)}
                  onChange={(e) => setBookingForm({ ...bookingForm, agreedRate: Number(e.target.value) * 100 })} required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setBookingTarget(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={bookingLoading || lorries.length === 0} className="btn-primary flex-1">
                  {bookingLoading ? 'Sending…' : 'Send Request'}
                </button>
              </div>
              {lorries.length === 0 && <p className="text-xs text-red-500 text-center">Please add a lorry first before booking a driver.</p>}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

