import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { TruckIcon, EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { useMsal } from "@azure/msal-react";
import { loginRequest } from "../authConfig";

export default function Login() {
  const { login, loginMobile, verifyLoginOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || null;

  // Sign-in mode: 'mobile' or 'email'
  const [mode, setMode] = useState('mobile');
  
  // Email form state
  const [emailForm, setEmailForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  // Mobile form state
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  const redirectAfterLogin = (user) => {
    const dest = from || (user.role === 'driver' ? '/driver/dashboard' : user.role === 'owner' ? '/owner/dashboard' : '/admin');
    navigate(dest, { replace: true });
  };

  const { instance } = useMsal();

  const handleAzureLogin = async () => {
    setLoading(true);
    try {
      const response = await instance.loginPopup(loginRequest);
      // In a full implementation, you would pass response.accessToken to backend for Entra validation
      // and issue a local session or redirect.
      toast.success(`Azure login success for ${response.account.name}`);
      // redirectAfterLogin(user);
    } catch (e) {
      toast.error('Azure Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(emailForm.email, emailForm.password);
      toast.success(`Welcome back, ${user.name}!`);
      redirectAfterLogin(user);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!phone.trim()) {
      toast.error('Mobile number is required');
      return;
    }

    setLoading(true);
    try {
      const response = await loginMobile(phone);
      setOtpSent(true);
      toast.success(response.message || 'OTP sent successfully!');
      
      if (response.otp) {
        setDevOtp(response.otp);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      toast.error('Please enter the OTP');
      return;
    }

    setLoading(true);
    try {
      const user = await verifyLoginOtp(phone, otp);
      toast.success(`Welcome back, ${user.name}!`);
      redirectAfterLogin(user);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-start md:items-center justify-center py-8 md:py-12 px-4">
      <div className="w-full max-w-md mx-auto">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 font-extrabold text-2xl mb-2" style={{ color: '#7E102C' }}>
            <TruckIcon className="w-8 h-8" />
            RDA
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#ffd0d8' }}>Welcome back</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,220,228,0.8)' }}>Sign in to your account</p>
        </div>

        <div style={{ background: 'rgba(12,0,5,0.75)', border: '1px solid rgba(255,60,80,0.2)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }} className="rounded-2xl p-5 sm:p-7">
          {/* Mode Selector */}
          {!otpSent && (
            <div className="grid grid-cols-2 gap-2 mb-6">
              <button
                type="button"
                onClick={() => setMode('mobile')}
                className="py-2 rounded-xl text-xs font-semibold transition-all border"
                style={mode === 'mobile' ? { background: '#7E102C', color: '#fff', borderColor: '#7E102C' } : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,208,216,0.7)', borderColor: 'rgba(255,60,80,0.15)' }}
              >
                Mobile Number
              </button>
              <button
                type="button"
                onClick={() => setMode('email')}
                className="py-2 rounded-xl text-xs font-semibold transition-all border"
                style={mode === 'email' ? { background: '#7E102C', color: '#fff', borderColor: '#7E102C' } : { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,208,216,0.7)', borderColor: 'rgba(255,60,80,0.15)' }}
              >
                Email & Password
              </button>
            </div>
          )}

          {/* Mobile Sign In */}
          {mode === 'mobile' && (
            <div>
              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="space-y-5">
                  <div>
                    <label className="label">Mobile Number</label>
                    <input
                      type="tel"
                      className="input"
                      placeholder="e.g. +91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                    {loading ? 'Sending OTP…' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-5">
                  <div>
                    <label className="label">Enter 6-Digit OTP</label>
                    <input
                      type="text"
                      maxLength={6}
                      className="input text-center text-xl tracking-widest font-bold"
                      placeholder="000000"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      required
                    />
                  </div>

                  {devOtp && (
                    <div className="p-3 rounded-xl text-center text-sm border" style={{ background: 'rgba(255,60,80,0.1)', borderColor: 'rgba(255,60,80,0.3)', color: '#ff9eb0' }}>
                      <strong>[Demo Mode]</strong> Your OTP is: <code className="bg-black bg-opacity-40 px-2 py-0.5 rounded font-mono text-base">{devOtp}</code>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button type="button" onClick={() => setOtpSent(false)} className="btn-secondary flex-1 py-2.5">
                      Back
                    </button>
                    <button type="submit" disabled={loading} className="btn-primary flex-1 py-2.5">
                      {loading ? 'Signing in…' : 'Verify & Sign In'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Email Sign In */}
          {mode === 'email' && (
            <form onSubmit={handleEmailSubmit} noValidate className="space-y-5">
              <div>
                <label className="label">Email address</label>
                <input
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={emailForm.email}
                  onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })}
                  required
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    className="input pr-10"
                    placeholder="••••••••"
                    value={emailForm.password}
                    onChange={(e) => setEmailForm({ ...emailForm, password: e.target.value })}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-100" style={{ color: 'rgba(255,220,228,0.7)' }}
                    onClick={() => setShowPw(!showPw)}
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? 'Signing in…' : 'Sign In'}
              </button>

              <div className="text-right -mt-1">
                <Link to="/forgot-password" className="text-sm font-medium hover:underline" style={{ color: '#ff9eb0' }}>
                  Forgot password?
                </Link>
              </div>
            </form>
          )}

          <p className="text-center text-sm mt-5" style={{ color: 'rgba(255,220,228,0.8)' }}>
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold hover:underline" style={{ color: '#7E102C' }}>
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
