import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { bookingAPI, driverAPI, ownerAPI } from '../services/api';
import { CalendarDaysIcon, MapPinIcon, UserGroupIcon } from '@heroicons/react/24/outline';

const initialForm = {
  lorryId: '',
  startDate: '',
  endDate: '',
  agreedRate: '',
  pickupAddress: '',
  pickupCity: '',
  dropoffAddress: '',
  dropoffCity: '',
  cargoType: 'General Cargo',
  cargoNotes: '',
  currency: 'INR',
};

export default function BookDriver() {
  const { driverId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [driver, setDriver] = useState(null);
  const [lorries, setLorries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    const loadData = async () => {
      if (!user) {
        navigate('/login', { replace: true });
        return;
      }

      if (user.role !== 'owner') {
        toast.error('Only lorry owners can request a booking');
        navigate('/drivers', { replace: true });
        return;
      }

      setLoading(true);
      try {
        const [{ data: driverData }, { data: lorriesData }] = await Promise.all([
          driverAPI.getById(driverId),
          ownerAPI.getLorries(),
        ]);

        setDriver(driverData.driver);
        const nextLorries = lorriesData.lorries || [];
        setLorries(nextLorries);
        setForm((current) => ({
          ...current,
          lorryId: current.lorryId || nextLorries[0]?.id || '',
        }));
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to load booking details');
        navigate('/drivers', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [driverId, navigate, user]);

  const selectedLorry = useMemo(
    () => lorries.find((lorry) => lorry.id === form.lorryId) || null,
    [form.lorryId, lorries]
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.lorryId) {
      toast.error('Select a lorry before booking');
      return;
    }

    if (!form.startDate || !form.endDate) {
      toast.error('Choose booking dates');
      return;
    }

    if (!form.pickupAddress || !form.pickupCity || !form.dropoffAddress || !form.dropoffCity) {
      toast.error('Add pickup and dropoff details');
      return;
    }

    const agreedRate = Number(form.agreedRate);
    if (!Number.isFinite(agreedRate) || agreedRate <= 0) {
      toast.error('Enter a valid agreed rate');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await bookingAPI.create({
        driverId,
        lorryId: form.lorryId,
        startDate: form.startDate,
        endDate: form.endDate,
        agreedRate,
        currency: form.currency,
        pickupLocation: {
          address: form.pickupAddress,
          city: form.pickupCity,
        },
        dropoffLocation: {
          address: form.dropoffAddress,
          city: form.dropoffCity,
        },
        cargo: {
          type: form.cargoType,
          notes: form.cargoNotes,
        },
      });

      toast.success('Booking request sent');
      navigate(`/bookings/${data.booking.id}`, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  if (!driver) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 md:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
        <section className="glass-panel premium-border rounded-[32px] p-6 md:p-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-red-400 font-black mb-2">Book a driver</p>
              <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">Request booking from your phone</h1>
              <p className="mt-2 text-slate-400">This form is optimized for mobile so you can create a booking anywhere you have signal.</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-8 p-4 rounded-3xl bg-white/5 border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center">
                <UserGroupIcon className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <div className="font-bold text-white">{driver.user?.name}</div>
                <div className="text-sm text-slate-400">{driver.licenseType} · {driver.yearsExperience || 0} years experience</div>
              </div>
            </div>
            <div className="sm:ml-auto flex items-center gap-2 text-sm text-slate-400">
              <MapPinIcon className="w-5 h-5 text-red-400" />
              {driver.baseLocation?.city || 'Unknown'}, {driver.baseLocation?.country || 'India'}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="label mb-2 block">Lorry</label>
              <select name="lorryId" className="input" value={form.lorryId} onChange={handleChange}>
                <option value="">Select your lorry</option>
                {lorries.map((lorry) => (
                  <option key={lorry.id} value={lorry.id}>
                    {lorry.registrationNumber} · {lorry.make} {lorry.model}
                  </option>
                ))}
              </select>
              {lorries.length === 0 && (
                <p className="mt-2 text-sm text-amber-400">Add a lorry in your dashboard before booking.</p>
              )}
            </div>

            <div>
              <label className="label mb-2 flex items-center gap-2"><CalendarDaysIcon className="w-4 h-4 text-red-400" />Start Date</label>
              <input type="date" name="startDate" className="input" value={form.startDate} onChange={handleChange} />
            </div>

            <div>
              <label className="label mb-2 flex items-center gap-2"><CalendarDaysIcon className="w-4 h-4 text-red-400" />End Date</label>
              <input type="date" name="endDate" className="input" value={form.endDate} onChange={handleChange} />
            </div>

            <div>
              <label className="label mb-2">Pickup Address</label>
              <input name="pickupAddress" className="input" placeholder="Warehouse, street, area" value={form.pickupAddress} onChange={handleChange} />
            </div>

            <div>
              <label className="label mb-2">Pickup City</label>
              <input name="pickupCity" className="input" placeholder="Mumbai" value={form.pickupCity} onChange={handleChange} />
            </div>

            <div>
              <label className="label mb-2">Dropoff Address</label>
              <input name="dropoffAddress" className="input" placeholder="Delivery address" value={form.dropoffAddress} onChange={handleChange} />
            </div>

            <div>
              <label className="label mb-2">Dropoff City</label>
              <input name="dropoffCity" className="input" placeholder="Pune" value={form.dropoffCity} onChange={handleChange} />
            </div>

            <div>
              <label className="label mb-2">Cargo Type</label>
              <select name="cargoType" className="input" value={form.cargoType} onChange={handleChange}>
                <option>General Cargo</option>
                <option>Hazardous Materials</option>
                <option>Perishables / Refrigerated</option>
                <option>Bulk / Aggregate</option>
                <option>Machinery & Equipment</option>
                <option>Furniture & Removals</option>
                <option>Automotive Parts</option>
                <option>Construction Materials</option>
                <option>Livestock</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="label mb-2">Agreed Rate</label>
              <input name="agreedRate" type="number" min="1" className="input" placeholder="15000" value={form.agreedRate} onChange={handleChange} />
            </div>

            <div className="md:col-span-2">
              <label className="label mb-2">Cargo Notes</label>
              <textarea name="cargoNotes" className="input min-h-[120px]" placeholder="Load size, handling instructions, special requirements" value={form.cargoNotes} onChange={handleChange} />
            </div>

            <div className="md:col-span-2 flex flex-col sm:flex-row gap-3 pt-2">
              <button type="button" className="btn-secondary flex-1 py-3.5" onClick={() => navigate(-1)}>Cancel</button>
              <button type="submit" className="btn-primary flex-1 py-3.5" disabled={submitting || lorries.length === 0}>
                {submitting ? 'Sending request...' : 'Request Booking'}
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-5">
          <div className="glass-panel premium-border rounded-[32px] p-6 sticky top-24">
            <h2 className="text-xl font-black text-white mb-4">Booking summary</h2>
            <div className="space-y-3 text-sm text-slate-400">
              <div className="flex justify-between gap-4"><span>Driver</span><span className="text-white text-right">{driver.user?.name}</span></div>
              <div className="flex justify-between gap-4"><span>Lorry</span><span className="text-white text-right">{selectedLorry ? `${selectedLorry.registrationNumber}` : 'Not selected'}</span></div>
              <div className="flex justify-between gap-4"><span>Dates</span><span className="text-white text-right">{form.startDate || 'Start'} → {form.endDate || 'End'}</span></div>
              <div className="flex justify-between gap-4"><span>Pickup</span><span className="text-white text-right">{form.pickupCity || 'City'} </span></div>
              <div className="flex justify-between gap-4"><span>Dropoff</span><span className="text-white text-right">{form.dropoffCity || 'City'}</span></div>
            </div>
            <div className="mt-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-sm text-red-100">
              The booking request is submitted instantly and can be tracked from your dashboard after confirmation.
            </div>
          </div>
          <div className="glass-panel premium-border rounded-[32px] p-6">
            <h3 className="font-black text-white mb-2">Mobile access</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Share the link to this app on your mobile browser. The route is public, responsive, and works from anywhere as long as the API URL points to your deployed backend.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}