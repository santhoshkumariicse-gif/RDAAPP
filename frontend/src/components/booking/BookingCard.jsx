import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { CalendarIcon, MapPinIcon, TruckIcon } from '@heroicons/react/24/outline';

const STATUS_CLASSES = {
  pending: 'badge-pending',
  confirmed: 'badge-confirmed',
  'in_progress': 'badge-in_progress',
  completed: 'badge-completed',
  cancelled: 'badge-cancelled',
};

export default function BookingCard({ booking, viewer = 'owner', onAction }) {
  const start = new Date(booking.startDate);
  const end = new Date(booking.endDate);
  const lorry = booking.lorry;
  const driver = booking.driver?.user;
  const owner = booking.owner?.user;

  return (
    <div className="card hover:shadow-md transition-shadow" style={{ borderColor: 'rgba(255,60,90,0.22)' }}>
      {/* Top row */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-semibold" style={{ color: '#fff' }}>
            {viewer === 'owner' ? `Driver: ${driver?.name || '—'}` : `Company: ${booking.owner?.companyName || owner?.name || '—'}`}
          </h3>
          <p className="text-xs font-mono mt-0.5" style={{ color: 'rgba(255,180,195,0.5)' }}>Booking #{booking._id?.slice(-8).toUpperCase()}</p>
        </div>
        <span className={STATUS_CLASSES[booking.status] || 'badge'}>
          {booking.status}
        </span>
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-4" style={{ color: 'rgba(255,220,228,0.75)' }}>
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 flex-shrink-0" style={{ color: '#ff6080' }} />
          <span>{format(start, 'dd MMM yyyy')} → {format(end, 'dd MMM yyyy')}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPinIcon className="w-4 h-4 flex-shrink-0" style={{ color: '#ff6080' }} />
          <span>{booking.pickupLocation?.city} → {booking.dropoffLocation?.city}</span>
        </div>
        {lorry && (
          <div className="flex items-center gap-2">
            <TruckIcon className="w-4 h-4 flex-shrink-0" style={{ color: '#ff6080' }} />
            <span>{lorry.make} {lorry.model} ({lorry.registrationNumber})</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <span className="font-semibold" style={{ color: '#fff' }}>
            ₹{((booking.totalAmount || 0) / 100).toFixed(2)}
          </span>
          <span className="text-xs" style={{ color: 'rgba(255,180,195,0.5)' }}>total</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 flex-wrap">
        <Link to={`/bookings/${booking._id}`} className="btn-secondary text-sm py-1.5 px-3">
          View Details
        </Link>
        {onAction && booking.status === 'pending' && viewer === 'driver' && (
          <button
            onClick={() => onAction('confirm', booking._id)}
            className="btn-primary text-sm py-1.5 px-3"
          >
            Confirm
          </button>
        )}
        {onAction && booking.status === 'in_progress' && viewer === 'driver' && (
          <button
            onClick={() => onAction('complete', booking._id)}
            className="btn-primary text-sm py-1.5 px-3"
          >
            Mark Complete
          </button>
        )}
        {onAction && ['pending', 'confirmed'].includes(booking.status) && (
          <button
            onClick={() => onAction('cancel', booking._id)}
            className="btn-danger text-sm py-1.5 px-3"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

