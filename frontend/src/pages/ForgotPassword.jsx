import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { TruckIcon } from '@heroicons/react/24/outline';
import { authAPI } from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.forgotPassword(email);
      toast.success(data?.message || 'If an account exists, a reset email has been sent.');
      setEmail('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request password reset');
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
          <h1 className="text-2xl font-bold" style={{ color: '#ffd0d8' }}>Forgot Password</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,220,228,0.8)' }}>
            Enter your Gmail and we will send a reset link.
          </p>
        </div>

        <div style={{ background: 'rgba(12,0,5,0.75)', border: '1px solid rgba(255,60,80,0.2)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }} className="rounded-2xl p-7">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Gmail address</label>
              <input
                type="email"
                className="input"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>

          <p className="text-center text-sm mt-5" style={{ color: 'rgba(255,220,228,0.8)' }}>
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold hover:underline" style={{ color: '#7E102C' }}>
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
