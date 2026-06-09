import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { TruckIcon } from '@heroicons/react/24/outline';
import { authAPI } from '../services/api';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const verifyAttempted = useRef(false);

  useEffect(() => {
    if (verifyAttempted.current) return;
    verifyAttempted.current = true;
    
    authAPI.verifyEmail(token)
      .then((res) => {
        toast.success(res.data?.message || 'Email verified successfully');
        setLoading(false);
        navigate('/login', { replace: true });
      })
      .catch((err) => {
        const msg = err.response?.data?.message || 'Verification failed';
        setError(msg);
        toast.error(msg);
        setLoading(false);
      });
  }, [token, navigate]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 font-extrabold text-2xl mb-2" style={{ color: '#7E102C' }}>
            <TruckIcon className="w-8 h-8" />
            RDA
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#ffd0d8' }}>Email Verification</h1>
        </div>

        <div style={{ background: 'rgba(12,0,5,0.75)', border: '1px solid rgba(255,60,80,0.2)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }} className="rounded-2xl p-7 text-center space-y-4">
          {loading ? (
            <p className="text-sm" style={{ color: 'rgba(255,220,228,0.8)' }}>
              Verifying your email, please wait...
            </p>
          ) : error ? (
            <div className="space-y-4">
              <p className="text-sm" style={{ color: '#ff4d4d' }}>{error}</p>
              <Link to="/login" className="btn-primary w-full py-2.5 inline-block">
                Back to Login
              </Link>
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'rgba(255,220,228,0.8)' }}>
              Redirecting to login...
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
