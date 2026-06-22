import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { driverAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { 
  StarIcon, 
  MapPinIcon, 
  IdentificationIcon, 
  BriefcaseIcon, 
  PhoneIcon, 
  EnvelopeIcon,
  CalendarDaysIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';

export default function DriverProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDriver = async () => {
      try {
        const { data } = await driverAPI.getById(id);
        setDriver(data.driver);
      } catch (err) {
        toast.error('Failed to load driver profile');
        navigate('/drivers');
      } finally {
        setLoading(false);
      }
    };
    fetchDriver();
  }, [id, navigate]);

  const handleBook = () => {
    if (!user) { 
      navigate('/login'); 
      return; 
    }
    if (user.role !== 'owner') { 
      toast.error('Only lorry owners can book drivers'); 
      return; 
    }
    navigate(`/book/${id}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="spinner h-12 w-12" />
      </div>
    );
  }

  if (!driver) return null;

  const driverUser = driver.user || {};
  const rating = driver.averageRating || 0;
  const stars = Array.from({ length: 5 }, (_, i) => i < Math.round(rating) ? 'filled' : 'empty');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button 
        onClick={() => navigate(-1)} 
        className="text-sm hover:underline mb-6 flex items-center gap-2"
        style={{ color: 'rgba(255,180,195,0.7)' }}
      >
        &larr; Back to Results
      </button>

      <div className="card shadow-xl p-6 md:p-10 flex flex-col md:flex-row gap-10">
        
        {/* Profile Info */}
        <div className="flex-1 space-y-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {driverUser.avatar ? (
              <img 
                src={driverUser.avatar} 
                alt={driverUser.name} 
                className="w-24 h-24 rounded-full object-cover shadow-lg flex-shrink-0"
                style={{ border: '2px solid rgba(255,60,80,0.4)' }}
              />
            ) : (
              <div 
                className="w-24 h-24 rounded-full font-bold text-4xl flex items-center justify-center flex-shrink-0 shadow-lg" 
                style={{ background: 'rgba(168,0,40,0.3)', color: '#ff8099', border: '2px solid rgba(255,60,80,0.4)' }}
              >
                {driverUser.name?.charAt(0).toUpperCase() || 'D'}
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold mb-2" style={{ color: '#fff' }}>{driverUser.name}</h1>
              <div className="flex items-center gap-1">
                {stars.map((s, i) =>
                  s === 'filled' ? (
                    <StarIconSolid key={i} className="w-5 h-5 text-amber-400" />
                  ) : (
                    <StarIcon key={i} className="w-5 h-5" style={{ color: 'rgba(255,180,195,0.35)' }} />
                  )
                )}
                <span className="text-sm font-medium ml-2" style={{ color: 'rgba(255,200,215,0.8)' }}>
                  {rating.toFixed(1)} ({driver.totalRatings || 0} reviews)
                </span>
                <span className="mx-3 text-gray-500">•</span>
                <span className="text-sm font-semibold px-3 py-1 rounded-full" style={{ background: 'rgba(168,0,40,0.25)', color: '#ff8099', border: '1px solid rgba(255,60,80,0.3)' }}>
                  {driver.licenseType}
                </span>
              </div>
            </div>
          </div>

          {driver.bio && (
            <div>
              <h3 className="text-lg font-semibold mb-3" style={{ color: 'rgba(255,220,228,0.9)' }}>About</h3>
              <p className="text-base leading-relaxed" style={{ color: 'rgba(255,200,215,0.7)' }}>
                {driver.bio}
              </p>
            </div>
          )}

          <div>
            <h3 className="text-lg font-semibold mb-4" style={{ color: 'rgba(255,220,228,0.9)' }}>Driver Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm" style={{ color: 'rgba(255,200,215,0.75)' }}>
              <div className="flex items-center gap-3">
                <MapPinIcon className="w-5 h-5" style={{ color: '#ff6080' }} />
                <span className="text-base">{driver.baseLocation?.city || 'Unknown'}, {driver.baseLocation?.state || ''} {driver.baseLocation?.country || 'India'}</span>
              </div>
              <div className="flex items-center gap-3">
                <IdentificationIcon className="w-5 h-5" style={{ color: '#ff6080' }} />
                <span className="text-base">License: {driver.licenseType} <span className="opacity-70">({driver.licenseNumber})</span></span>
              </div>
              <div className="flex items-center gap-3">
                <BriefcaseIcon className="w-5 h-5" style={{ color: '#ff6080' }} />
                <span className="text-base">{driver.yearsExperience || 0} yrs exp &middot; {driver.totalTrips || 0} trips</span>
              </div>
              {driverUser.createdAt && (
                <div className="flex items-center gap-3">
                  <CalendarDaysIcon className="w-5 h-5" style={{ color: '#ff6080' }} />
                  <span className="text-base">Joined {new Date(driverUser.createdAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>
          
          {(user?.role === 'owner' || user?.role === 'admin') && (
            <div className="pt-2 border-t border-red-900/40">
              <h3 className="text-lg font-semibold mb-4 mt-4" style={{ color: 'rgba(255,220,228,0.9)' }}>Contact Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm" style={{ color: 'rgba(255,200,215,0.75)' }}>
                <div className="flex items-center gap-3">
                  <PhoneIcon className="w-5 h-5" style={{ color: '#ff6080' }} />
                  <span className="text-base">{driverUser.phone || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <EnvelopeIcon className="w-5 h-5" style={{ color: '#ff6080' }} />
                  <span className="text-base">{driverUser.email || 'N/A'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Panel */}
        <div className="w-full md:w-80 flex flex-col gap-4">
          <div className="card bg-black/40 border border-red-900/40 p-6 rounded-2xl text-center space-y-5 shadow-inner">
             {driver.isAvailable !== false ? (
              <div>
                <span className="inline-block px-4 py-1.5 bg-green-900/30 text-green-400 border border-green-700/50 rounded-full text-sm font-bold mb-4">
                  Currently Available
                </span>
                <p className="text-sm mb-6" style={{ color: 'rgba(255,200,215,0.6)' }}>
                   This driver is accepting new bookings.
                </p>
              </div>
             ) : (
                <div>
                <span className="inline-block px-4 py-1.5 bg-red-900/30 text-red-500 border border-red-700/50 rounded-full text-sm font-bold mb-4">
                  Unavailable
                </span>
                <p className="text-sm mb-6" style={{ color: 'rgba(255,200,215,0.6)' }}>
                   This driver is not accepting new bookings right now.
                </p>
              </div>
             )}

            {(!user || user.role === 'owner') && driver.isAvailable !== false && (
              <button 
                onClick={handleBook}
                className="btn-primary w-full py-3.5 text-base font-semibold tracking-wide hidden md:inline-flex"
              >
                Request Booking
              </button>
            )}
          </div>
        </div>
      </div>

      {(!user || user.role === 'owner') && driver.isAvailable !== false && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 p-4" style={{ background: 'linear-gradient(180deg, rgba(8,11,16,0), rgba(8,11,16,0.94) 35%, rgba(8,11,16,0.98))' }}>
          <button
            onClick={handleBook}
            className="btn-primary w-full py-4 text-base font-semibold tracking-wide shadow-2xl shadow-red-600/25"
          >
            Book This Driver
          </button>
        </div>
      )}
    </div>
  );
}
