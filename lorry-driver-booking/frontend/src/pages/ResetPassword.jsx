import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { TruckIcon, EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { authAPI } from '../services/api';

export default function ResetPassword() {
  const navigate = useNavigate();
  const { token } = useParams();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const { data } = await authAPI.resetPassword(token, password);
      toast.success(data?.message || 'Password reset successful');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 font-extrabold text-2xl mb-2" style={{ color: '#7E102C' }}>
            <TruckIcon className="w-8 h-8" />
            RDA
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#ffd0d8' }}>Reset Password</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,220,228,0.8)' }}>
            Enter your new password below.
          </p>
        </div>

        <div style={{ background: 'rgba(12,0,5,0.75)', border: '1px solid rgba(255,60,80,0.2)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }} className="rounded-2xl p-7">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">New Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,220,228,0.7)' }} onClick={() => setShowPw(!showPw)}>
                  {showPw ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="label">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirmPw ? 'text' : 'password'}
                  className="input pr-10"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,220,228,0.7)' }} onClick={() => setShowConfirmPw(!showConfirmPw)}>
                  {showConfirmPw ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Resetting…' : 'Reset Password'}
            </button>
          </form>

          <p className="text-center text-sm mt-5" style={{ color: 'rgba(255,220,228,0.8)' }}>
            Back to{' '}
            <Link to="/login" className="font-semibold hover:underline" style={{ color: '#7E102C' }}>
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
