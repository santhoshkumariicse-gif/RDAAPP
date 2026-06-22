import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookingAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  CalendarIcon, MapPinIcon, TruckIcon, UserIcon,
  StarIcon, ArrowLeftIcon, CubeIcon,
} from '@heroicons/react/24/outline';

const STATUS_CLASSES = {
  pending: 'badge-pending', confirmed: 'badge-confirmed',
  'in_progress': 'badge-in_progress', completed: 'badge-completed', cancelled: 'badge-cancelled',
};

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-3 last:border-0" style={{ borderBottom: '1px solid rgba(255,60,80,0.12)' }}>
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: '#ff6080' }} />
      <div>
        <p className="text-xs" style={{ color: 'rgba(255,180,195,0.55)' }}>{label}</p>
        <p className="text-sm font-medium" style={{ color: '#fff' }}>{value}</p>
      </div>
    </div>
  );
}

export default function BookingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Review form
  const [showReview, setShowReview] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  useEffect(() => {
    bookingAPI.getById(id).then(({ data }) => setBooking(data.booking)).catch(() => toast.error('Booking not found')).finally(() => setLoading(false));
  }, [id]);

  const handleAction = async (action) => {
    setActionLoading(true);
    try {
      if (action === 'confirm') await bookingAPI.confirm(id);
      if (action === 'complete') await bookingAPI.complete(id);
      if (action === 'cancel') {
        const reason = window.prompt('Reason for cancellation:') || '';
        await bookingAPI.cancel(id, reason);
      }
      toast.success('Booking updated!');
      const { data } = await bookingAPI.getById(id);
      setBooking(data.booking);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await bookingAPI.review(id, reviewForm);
      toast.success('Review submitted!');
      const { data } = await bookingAPI.getById(id);
      setBooking(data.booking);
      setShowReview(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-20" style={{ color: 'rgba(255,200,215,0.65)' }}>
        <p>Booking not found.</p>
        <button onClick={() => navigate(-1)} className="btn-secondary mt-4">Go Back</button>
      </div>
    );
  }

  const driver = booking.driver;
  const owner = booking.owner;
  const lorry = booking.lorry;
  const isOwner = user?.role === 'owner';
  const isDriver = user?.role === 'driver';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm mb-6 transition-colors" style={{ color: 'rgba(255,200,215,0.65)' }}>
        <ArrowLeftIcon className="w-4 h-4" /> Back
      </button>

      <div className="card mb-4">
        {/* Status header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold" style={{ color: '#fff' }}>Booking Details</h1>
            <p className="text-xs font-mono mt-0.5" style={{ color: 'rgba(255,180,195,0.5)' }}>#{booking._id?.slice(-12).toUpperCase()}</p>
          </div>
          <span className={`${STATUS_CLASSES[booking.status] || 'badge'} text-sm`}>
            {booking.status}
          </span>
        </div>

        {/* Info rows */}
        <div className="mb-6">
          <InfoRow icon={CalendarIcon} label="Period"
            value={`${format(new Date(booking.startDate), 'dd MMM yyyy')} → ${format(new Date(booking.endDate), 'dd MMM yyyy')}`} />
          <InfoRow icon={MapPinIcon} label="Pickup" value={`${booking.pickupLocation?.address}, ${booking.pickupLocation?.city}`} />
          <InfoRow icon={MapPinIcon} label="Dropoff" value={`${booking.dropoffLocation?.address}, ${booking.dropoffLocation?.city}`} />
          {lorry && (
            <InfoRow icon={TruckIcon} label="Lorry" value={`${lorry.make} ${lorry.model} (${lorry.registrationNumber}) – ${lorry.type}`} />
          )}
          {booking.cargo?.description && (
            <InfoRow icon={CubeIcon} label="Cargo" value={`${booking.cargo.description} · ${booking.cargo.weightTons}t`} />
          )}
          <InfoRow icon={UserIcon} label="Driver" value={driver?.user?.name || '—'} />
          <InfoRow icon={UserIcon} label="Company" value={owner?.companyName || owner?.user?.name || '—'} />
        </div>

        {/* Amount */}
        <div className="rounded-xl p-4 flex justify-between items-center mb-6" style={{ background: 'rgba(168,0,40,0.12)', border: '1px solid rgba(255,60,80,0.18)' }}>
          <div>
            <p className="text-xs" style={{ color: 'rgba(255,180,195,0.55)' }}>Daily Rate</p>
            <p className="font-semibold" style={{ color: '#fff' }}>₹{((booking.agreedRate || 0) / 100).toFixed(2)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs" style={{ color: 'rgba(255,180,195,0.55)' }}>Total Amount</p>
            <p className="text-xl font-bold" style={{ color: '#ff6080' }}>₹{((booking.totalAmount || 0) / 100).toFixed(2)}</p>
          </div>
        </div>

        {/* Cancellation reason */}
        {booking.status === 'cancelled' && booking.cancellationReason && (
          <div className="rounded-lg p-3 mb-4" style={{ background: 'rgba(200,0,50,0.12)', border: '1px solid rgba(200,0,50,0.25)', color: '#ff8099' }}>
            <strong>Cancellation reason:</strong> {booking.cancellationReason}
          </div>
        )}

        {/* Review */}
        {booking.review?.rating ? (
          <div className="rounded-xl p-4 mb-4" style={{ background: 'rgba(200,150,0,0.1)', border: '1px solid rgba(200,150,0,0.2)' }}>
            <p className="text-sm font-semibold mb-1" style={{ color: '#ffd580' }}>Your Review</p>
            <div className="flex items-center gap-1 mb-1">
              {Array.from({ length: 5 }, (_, i) => (
                <StarIcon key={i} className={`w-4 h-4 ${i < booking.review.rating ? 'text-amber-400' : ''}`} style={i >= booking.review.rating ? { color: 'rgba(255,180,195,0.3)' } : {}} />
              ))}
            </div>
            <p className="text-sm" style={{ color: 'rgba(255,230,235,0.8)' }}>{booking.review.comment}</p>
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex gap-3 flex-wrap">
          {isDriver && booking.status === 'pending' && (
            <button onClick={() => handleAction('confirm')} disabled={actionLoading} className="btn-primary">Confirm Booking</button>
          )}
          {isDriver && booking.status === 'in_progress' && (
            <button onClick={() => handleAction('complete')} disabled={actionLoading} className="btn-primary">Mark as Completed</button>
          )}
          {['pending', 'confirmed'].includes(booking.status) && (
            <button onClick={() => handleAction('cancel')} disabled={actionLoading} className="btn-danger">Cancel Booking</button>
          )}
          {isOwner && booking.status === 'completed' && !booking.review?.rating && (
            <button onClick={() => setShowReview(!showReview)} className="btn-secondary">Leave a Review</button>
          )}
        </div>

        {/* Review form */}
        {showReview && (
          <form onSubmit={handleReview} className="mt-4 pt-4 space-y-3" style={{ borderTop: '1px solid rgba(255,60,80,0.15)' }}>
            <h3 className="font-semibold" style={{ color: '#fff' }}>Review Driver</h3>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((r) => (
                <button key={r} type="button" onClick={() => setReviewForm({ ...reviewForm, rating: r })}>
                  <StarIcon className={`w-7 h-7 transition-colors ${r <= reviewForm.rating ? 'text-amber-400' : ''}`} style={r > reviewForm.rating ? { color: 'rgba(255,180,195,0.3)' } : {}} />
                </button>
              ))}
            </div>
            <textarea rows={3} className="input resize-none" placeholder="Write a comment…"
              value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
            <button type="submit" disabled={actionLoading} className="btn-primary">{actionLoading ? 'Submitting…' : 'Submit Review'}</button>
          </form>
        )}
      </div>
    </div>
  );
}

