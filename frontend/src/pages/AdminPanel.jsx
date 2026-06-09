import { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import {
  UsersIcon, TruckIcon, CalendarDaysIcon,
  CheckCircleIcon, XCircleIcon, ChartBarIcon,
} from '@heroicons/react/24/outline';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line,
} from 'recharts';

const STATUS_CLASSES = {
  pending: 'badge-pending', confirmed: 'badge-confirmed',
  'in_progress': 'badge-in_progress', completed: 'badge-completed', cancelled: 'badge-cancelled',
};
const TABS = ['Overview', 'Users', 'Bookings', 'Analytics', 'All Data'];

export default function AdminPanel() {
  const [tab, setTab] = useState('Overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [allData, setAllData] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    if (tab === 'Overview') fetchStats();
    if (tab === 'Users') fetchUsers();
    if (tab === 'Bookings') fetchBookings();
    if (tab === 'Analytics') fetchAnalytics();
    if (tab === 'All Data') fetchAllData();
  }, [tab]);

  const fetchStats = async () => {
    setLoading(true);
    try { const { data } = await adminAPI.getStats(); setStats(data.stats); }
    catch { toast.error('Failed to load stats'); }
    finally { setLoading(false); }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (userSearch) params.search = userSearch;
      const { data } = await adminAPI.getUsers(params);
      setUsers(data.users || []);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const { data } = await adminAPI.getBookings(params);
      setBookings(data.bookings || []);
    } catch { toast.error('Failed to load bookings'); }
    finally { setLoading(false); }
  };

  const fetchAnalytics = async () => {
    setLoading(true);
    try { const { data } = await adminAPI.getAnalytics(); setAnalytics(data.analytics); }
    catch { toast.error('Failed to load analytics'); }
    finally { setLoading(false); }
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getAllData();
      setAllData(data);
    } catch {
      toast.error('Failed to load unrestricted data');
    } finally {
      setLoading(false);
    }
  };

  const exportSelection = (type) => {
    if (!allData || !allData.data) return;
    const data = {
      users: allData.data.users || [],
      drivers: allData.data.drivers || [],
      owners: allData.data.owners || [],
      bookings: allData.data.bookings || [],
      lorries: allData.data.lorries || [],
      availabilities: allData.data.availabilities || [],
      wallets: allData.data.wallets || []
    };

    if (type === 'json') {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Full_Dump_${format(new Date(), 'yyyy-MM-dd')}.json`;
      link.click();
      toast.success('JSON Dump Downloaded');
      return;
    }

    const wb = XLSX.utils.book_new();
    Object.keys(data).forEach(key => {
      const ws = XLSX.utils.json_to_sheet(data[key]);
      XLSX.utils.book_append_sheet(wb, ws, key);
    });

    if (type === 'xlsx') {
      XLSX.writeFile(wb, `Admin_Export_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
      toast.success('Excel Exported');
    } else if (type === 'csv') {
      const firstSheet = wb.SheetNames[0];
      const csv = XLSX.utils.sheet_to_csv(wb.Sheets[firstSheet]);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `Admin_Export_${firstSheet}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
      link.click();
      toast.success('CSV (Users) Exported');
    }
  };

  const getFilteredData = (list) => {
    if (!globalSearch || !list) return list || [];
    const s = globalSearch.toLowerCase();
    return list.filter(item => {
      return JSON.stringify(item).toLowerCase().includes(s);
    });
  };

  const handleToggleUser = async (userId) => {
    try {
      const { data } = await adminAPI.toggleUserStatus(userId);
      toast.success(data.message);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, isActive: !u.isActive } : u)));
    } catch { toast.error('Failed to update user'); }
  };

  const bookingsByMonthData = analytics?.bookingsByMonth?.map((m) => ({
    name: `${m._id.year}/${String(m._id.month).padStart(2, '0')}`,
    bookings: m.count,
  })).reverse() || [];

  const routeData = analytics?.busiestRoutes?.map((r) => ({
    name: `${r._id.from} → ${r._id.to}`,
    count: r.count,
  })) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold mb-2" style={{ color: '#fff' }}>Admin Panel</h1>
      <p className="text-sm mb-8" style={{ color: 'rgba(255,200,215,0.65)' }}>Manage users, bookings, and platform analytics</p>

      {/* Tabs */}
      <div className="flex mb-6 gap-1 overflow-x-auto" style={{ borderBottom: '1px solid rgba(255,60,80,0.18)' }}>
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={tab === t ? 'tab-btn-active' : 'tab-btn-inactive'}>
            {t}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'Overview' && (
        <div>
          {loading || !stats ? (
            <div className="flex justify-center py-16"><div className="spinner h-8 w-8" /></div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                {[
                  { label: 'Total Users', value: stats.totalUsers, icon: UsersIcon, color: '#ff6080' },
                  { label: 'Drivers', value: stats.totalDrivers, icon: UsersIcon, color: '#d4a0ff' },
                  { label: 'Lorry Owners', value: stats.totalOwners, icon: TruckIcon, color: '#ffd580' },
                  { label: 'Total Bookings', value: stats.totalBookings, icon: CalendarDaysIcon, color: '#80ffbe' },
                  { label: 'Active Bookings', value: stats.activeBookings, icon: CheckCircleIcon, color: '#80ffdf' },
                  { label: 'Completed', value: stats.completedBookings, icon: CheckCircleIcon, color: '#80ffbe' },
                  { label: 'Cancelled', value: stats.cancelledBookings, icon: XCircleIcon, color: '#ff8099' },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="card flex items-center gap-3">
                    <Icon className="w-8 h-8 flex-shrink-0" style={{ color }} />
                    <div>
                      <p className="text-xs" style={{ color: 'rgba(255,200,215,0.6)' }}>{label}</p>
                      <p className="font-bold text-lg" style={{ color: '#fff' }}>{value}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent bookings */}
                <div className="card">
                  <h3 className="font-semibold mb-4" style={{ color: '#fff' }}>Recent Bookings</h3>
                  <div className="space-y-3">
                    {stats.recentBookings?.map((b) => (
                      <div key={b._id} className="flex items-center justify-between text-sm">
                        <div>
                          <span className="font-medium" style={{ color: '#fff' }}>{b.owner?.user?.name || '—'}</span>
                          <span style={{ color: 'rgba(255,180,195,0.5)' }}> → </span>
                          <span style={{ color: 'rgba(255,230,235,0.85)' }}>{b.driver?.user?.name || '—'}</span>
                        </div>
                        <span className={STATUS_CLASSES[b.status]}>{b.status}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top drivers */}
                <div className="card">
                  <h3 className="font-semibold mb-4" style={{ color: '#fff' }}>Top Drivers</h3>
                  <div className="space-y-3">
                    {stats.topDrivers?.map((d, i) => (
                      <div key={d._id} className="flex items-center gap-3 text-sm">
                        <span className="w-6 h-6 rounded-full font-bold text-xs flex items-center justify-center" style={{ background: 'rgba(168,0,40,0.25)', color: '#ff8099' }}>{i + 1}</span>
                        <div className="flex-1">
                          <span className="font-medium" style={{ color: '#fff' }}>{d.user?.name}</span>
                          <span className="ml-2" style={{ color: '#ffd580' }}>★ {(d.averageRating || 0).toFixed(1)}</span>
                        </div>
                        <span style={{ color: 'rgba(255,200,215,0.6)' }}>{d.totalTrips} trips</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Users */}
      {tab === 'Users' && (
        <div>
          <div className="flex flex-wrap gap-3 mb-5 items-end">
            <div className="flex-1 min-w-[180px]">
              <label className="label">Search</label>
              <input className="input" placeholder="Name or email…" value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchUsers()} />
            </div>
            <div>
              <label className="label">Role</label>
              <select className="input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="">All Roles</option>
                <option value="driver">Driver</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            <button onClick={fetchUsers} className="btn-primary py-2 px-4">Filter</button>
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><div className="spinner h-8 w-8" /></div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="themed-thead">
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody className="themed-tbody">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 pr-4 font-medium" style={{ color: '#fff' }}>{u.name}</td>
                      <td className="py-3 pr-4" style={{ color: 'rgba(255,220,228,0.7)' }}>{u.email}</td>
                      <td className="py-3 pr-4 capitalize" style={{ color: 'rgba(255,230,235,0.85)' }}>{u.role}</td>
                      <td className="py-3 pr-4" style={{ color: 'rgba(255,180,195,0.5)' }}>{format(new Date(u.createdAt), 'dd MMM yyyy')}</td>
                      <td className="py-3 pr-4">
                        <span className={`badge ${u.isActive ? 'badge-completed' : 'badge-cancelled'}`}>
                          {u.isActive ? 'Active' : 'Banned'}
                        </span>
                      </td>
                      <td className="py-3">
                        <button onClick={() => handleToggleUser(u._id)}
                          className={`text-xs px-2 py-1 rounded font-medium transition-colors ${u.isActive ? 'btn-danger' : 'btn-primary'}`}>
                          {u.isActive ? 'Ban' : 'Unban'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && <p className="text-center py-6 text-sm" style={{ color: 'rgba(255,180,195,0.5)' }}>No users found</p>}
            </div>
          )}
        </div>
      )}

      {/* Bookings */}
      {tab === 'Bookings' && (
        <div>
          <div className="flex gap-2 mb-5 flex-wrap">
            {['', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map((s) => (
              <button key={s} onClick={() => { setStatusFilter(s); fetchBookings(); }}
                className={statusFilter === s ? 'chip-active' : 'chip-inactive'}>
                {s || 'All'}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><div className="spinner h-8 w-8" /></div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="themed-thead">
                    <th>ID</th>
                    <th>Owner</th>
                    <th>Driver</th>
                    <th>Dates</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody className="themed-tbody">
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3 pr-4 font-mono text-xs" style={{ color: 'rgba(255,180,195,0.5)' }}>#{b._id?.slice(-8).toUpperCase()}</td>
                      <td className="py-3 pr-4" style={{ color: 'rgba(255,230,235,0.85)' }}>{b.owner?.user?.name || '—'}</td>
                      <td className="py-3 pr-4" style={{ color: 'rgba(255,230,235,0.85)' }}>{b.driver?.user?.name || '—'}</td>
                      <td className="py-3 pr-4 text-xs" style={{ color: 'rgba(255,200,215,0.65)' }}>
                        {format(new Date(b.startDate), 'dd/MM/yy')} → {format(new Date(b.endDate), 'dd/MM/yy')}
                      </td>
                      <td className="py-3 pr-4 font-medium" style={{ color: '#fff' }}>₹{((b.totalAmount || 0) / 100).toFixed(2)}</td>
                      <td className="py-3">
                        <span className={STATUS_CLASSES[b.status] || 'badge'}>{b.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bookings.length === 0 && <p className="text-center py-6 text-sm" style={{ color: 'rgba(255,180,195,0.5)' }}>No bookings found</p>}
            </div>
          )}
        </div>
      )}

      {/* Analytics */}
      {tab === 'Analytics' && (
        <div className="space-y-6">
          {loading || !analytics ? (
            <div className="flex justify-center py-16"><div className="spinner h-8 w-8" /></div>
          ) : (
            <>
              {bookingsByMonthData.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold mb-4 flex items-center gap-2" style={{ color: '#fff' }}><ChartBarIcon className="w-5 h-5" style={{ color: '#ff6080' }} /> Bookings Per Month</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={bookingsByMonthData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,60,80,0.12)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} />
                      <Tooltip contentStyle={{ background: 'rgba(12,0,5,0.9)', border: '1px solid rgba(255,60,80,0.3)', color: '#fff' }} />
                      <Line type="monotone" dataKey="bookings" stroke="#ff2050" strokeWidth={2} dot={{ r: 4, fill: '#ff2050' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              {routeData.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold mb-4" style={{ color: '#fff' }}>Busiest Routes</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={routeData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,60,80,0.12)" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} width={160} />
                      <Tooltip contentStyle={{ background: 'rgba(12,0,5,0.9)', border: '1px solid rgba(255,60,80,0.3)', color: '#fff' }} />
                      <Bar dataKey="count" fill="#c8002a" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {analytics.bookingsPerDriver?.length > 0 && (
                <div className="card">
                  <h3 className="font-semibold mb-4" style={{ color: '#fff' }}>Bookings Per Driver (Top 10)</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={analytics.bookingsPerDriver}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,60,80,0.12)" />
                      <XAxis dataKey="driverName" tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'rgba(255,200,215,0.7)' }} />
                      <Tooltip contentStyle={{ background: 'rgba(12,0,5,0.9)', border: '1px solid rgba(255,60,80,0.3)', color: '#fff' }} />
                      <Bar dataKey="totalBookings" fill="#e0003a" name="Total" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="completedBookings" fill="#80ffbe" name="Completed" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* All Data */}
      {tab === 'All Data' && (
        <div className="space-y-6">
          <div className="card flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="font-semibold" style={{ color: '#fff' }}>Unrestricted Platform Data</h3>
              <p className="text-sm" style={{ color: 'rgba(255,200,215,0.65)' }}>
                Full access to all entities in the system with no user/role/status filters.
              </p>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary py-2 px-4 text-sm" onClick={() => exportSelection('xlsx')}>Excel Export</button>
              <button className="btn-secondary py-2 px-4 text-sm" onClick={() => exportSelection('csv')}>Users CSV</button>
              <button className="btn-secondary py-2 px-4 text-sm" onClick={() => exportSelection('json')}>JSON Dump</button>
              <button className="btn-primary py-2 px-4 text-sm" onClick={fetchAllData}>Refresh</button>
            </div>
          </div>

          <div className="card">
            <label className="label">Global Search in All Data</label>
            <input
              className="input w-full max-w-md"
              placeholder="Search in all fields (ID, name, email, city...)"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
          </div>

          {loading || !allData ? (
            <div className="flex justify-center py-16"><div className="spinner h-8 w-8" /></div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {Object.entries(allData.counts || {}).map(([label, value]) => (
                  <div key={label} className="card text-center p-4">
                    <p className="text-xl font-bold" style={{ color: '#ff8099' }}>{value}</p>
                    <p className="text-xs capitalize" style={{ color: 'rgba(255,200,215,0.65)' }}>{label}</p>
                  </div>
                ))}
              </div>

              <div className="card overflow-x-auto">
                <h4 className="font-semibold mb-3" style={{ color: '#fff' }}>Users</h4>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="themed-thead">
                      <th>Name</th><th>Email</th><th>Role</th><th>Status</th>
                    </tr>
                  </thead>
                  <tbody className="themed-tbody">
                    {getFilteredData(allData.data?.users).map((u) => (
                      <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td className="capitalize">{u.role}</td><td>{u.isActive ? 'Active' : 'Inactive'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card overflow-x-auto">
                <h4 className="font-semibold mb-3" style={{ color: '#fff' }}>Drivers</h4>
                <table className="w-full text-sm">
                  <thead><tr className="themed-thead"><th>Name</th><th>License</th><th>Base City</th><th>Live</th></tr></thead>
                  <tbody className="themed-tbody">
                    {getFilteredData(allData.data?.drivers).map((d) => (
                      <tr key={d._id}><td>{d.user?.name || '—'}</td><td>{d.licenseType}</td><td>{d.baseLocation?.city || '—'}</td><td>{d.isLiveTracking ? 'Yes' : 'No'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card overflow-x-auto">
                <h4 className="font-semibold mb-3" style={{ color: '#fff' }}>Owners & Lorries</h4>
                <table className="w-full text-sm mb-5">
                  <thead><tr className="themed-thead"><th>Owner</th><th>Company</th><th>City</th><th>Bookings</th></tr></thead>
                  <tbody className="themed-tbody">
                    {getFilteredData(allData.data?.owners).map((o) => (
                      <tr key={o._id}><td>{o.user?.name || '—'}</td><td>{o.companyName}</td><td>{o.address?.city || '—'}</td><td>{o.totalBookings || 0}</td></tr>
                    ))}
                  </tbody>
                </table>
                <table className="w-full text-sm">
                  <thead><tr className="themed-thead"><th>Reg No</th><th>Make/Model</th><th>Type</th><th>Active</th></tr></thead>
                  <tbody className="themed-tbody">
                    {getFilteredData(allData.data?.lorries).map((l) => (
                      <tr key={l._id}><td>{l.registrationNumber}</td><td>{l.make} {l.model}</td><td>{l.type}</td><td>{l.isActive ? 'Yes' : 'No'}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card overflow-x-auto">
                <h4 className="font-semibold mb-3" style={{ color: '#fff' }}>Bookings</h4>
                <table className="w-full text-sm">
                  <thead><tr className="themed-thead"><th>ID</th><th>Owner</th><th>Driver</th><th>Route</th><th>Status</th></tr></thead>
                  <tbody className="themed-tbody">
                    {getFilteredData(allData.data?.bookings).map((b) => (
                      <tr key={b._id}>
                        <td>#{b._id.slice(-6).toUpperCase()}</td>
                        <td>{b.owner?.user?.name || '—'}</td>
                        <td>{b.driver?.user?.name || '—'}</td>
                        <td>{b.pickupLocation?.city || '—'} → {b.dropoffLocation?.city || '—'}</td>
                        <td><span className={STATUS_CLASSES[b.status] || 'badge'}>{b.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card overflow-x-auto">
                <h4 className="font-semibold mb-3" style={{ color: '#fff' }}>Availability & Wallets</h4>
                <table className="w-full text-sm mb-5">
                  <thead><tr className="themed-thead"><th>Driver</th><th>Weekly Slots</th><th>Blocked Dates</th><th>Extra Dates</th></tr></thead>
                  <tbody className="themed-tbody">
                    {(allData.data?.availabilities || []).map((a) => (
                      <tr key={a._id}><td>{a.driver?.user?.name || '—'}</td><td>{a.weeklySchedule?.length || 0}</td><td>{a.blockedDates?.length || 0}</td><td>{a.extraDates?.length || 0}</td></tr>
                    ))}
                  </tbody>
                </table>
                <table className="w-full text-sm">
                  <thead><tr className="themed-thead"><th>User</th><th>Role</th><th>Balance</th><th>Transactions</th></tr></thead>
                  <tbody className="themed-tbody">
                    {(allData.data?.wallets || []).map((w) => (
                      <tr key={w._id}><td>{w.user?.name || '—'}</td><td className="capitalize">{w.user?.role || '—'}</td><td>₹{Number(w.balance || 0).toFixed(2)}</td><td>{w.transactions?.length || 0}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

