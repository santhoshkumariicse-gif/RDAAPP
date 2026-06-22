import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { TruckIcon, XMarkIcon } from '@heroicons/react/24/outline';

const TERMS_VERSION = 'v1.0-2026-03-18';
const PRIVACY_VERSION = 'v1.0-2026-03-18';

const TERMS_POINTS = [
  {
    title: 'Service Scope',
    text: 'RDA provides a digital platform that connects lorry owners and drivers. RDA does not directly employ drivers and is not the carrier of goods unless separately agreed in writing.',
  },
  {
    title: 'Account Responsibility',
    text: 'You are responsible for keeping your login credentials secure and for all activity under your account. You must provide accurate profile and business information.',
  },
  {
    title: 'User Obligations',
    text: 'Drivers and owners must comply with all applicable traffic, transport, labor, tax, and safety laws. Required permits, licenses, and insurance must remain valid at all times.',
  },
  {
    title: 'Bookings and Payments',
    text: 'Booking terms, charges, wallet balances, and payment events displayed in the application will be treated as the official transaction record unless there is clear technical error.',
  },
  {
    title: 'Liability Limits',
    text: 'RDA is not liable for indirect, incidental, special, or consequential damages. To the maximum extent allowed by law, RDA total liability is limited to fees paid through the platform in the previous 3 months.',
  },
  {
    title: 'Suspension and Termination',
    text: 'RDA may suspend or terminate accounts involved in fraud, abuse, legal violations, unsafe operations, or repeated policy breaches without prior notice where required for safety or compliance.',
  },
  {
    title: 'Disputes and Governing Law',
    text: 'Users agree to first attempt good-faith resolution through support. Unresolved disputes are subject to jurisdiction and governing law as configured by RDA operations policy.',
  },
  {
    title: 'Policy Updates',
    text: 'RDA may update these terms to reflect legal or operational changes. Continued use after an update means you accept the revised terms from the effective date.',
  },
];

export default function Register() {
  const { registerMobile, verifyOtp } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  
  // Registration data
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('driver');
  const [transportName, setTransportName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  
  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error('Full Name is required');
      return;
    }
    
    if (!phone.trim()) {
      toast.error('Mobile number is required');
      return;
    }
    
    if (role === 'owner' && !transportName.trim()) {
      toast.error('Transport Name is required');
      return;
    }
    
    if (role === 'driver' && !licenseNumber.trim()) {
      toast.error('License Number is required');
      return;
    }
    
    if (!termsAccepted) {
      toast.error('Please accept the Terms and Conditions');
      return;
    }
    
    if (!privacyAccepted) {
      toast.error('Please accept the Privacy Policy');
      return;
    }
    
    setLoading(true);
    try {
      const response = await registerMobile(phone);
      setOtpSent(true);
      toast.success(response.message || 'OTP sent successfully!');
      
      if (response.otp) {
        setDevOtp(response.otp);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to send OTP';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    
    if (!otp.trim()) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    
    setLoading(true);
    try {
      const user = await verifyOtp({
        phone,
        otp,
        name,
        role,
        transportName: role === 'owner' ? transportName : undefined,
        licenseNumber: role === 'driver' ? licenseNumber : undefined,
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION
      });
      
      toast.success(`Account created! Welcome, ${user.name}!`);
      
      if (user.role === 'driver') {
        navigate('/driver/dashboard');
      } else {
        navigate('/owner/dashboard');
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Invalid or expired OTP';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-start md:items-center justify-center py-8 md:py-12 px-4 relative">
      {isTermsOpen && (
        <div className="fixed inset-0 z-50 px-4 py-8 flex items-center justify-center" style={{ background: 'rgba(0, 0, 0, 0.72)' }}>
          <div className="w-full max-w-2xl rounded-2xl border p-6 max-h-[85vh] overflow-y-auto" style={{ background: 'rgba(12,0,5,0.96)', borderColor: 'rgba(255,60,80,0.3)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-xl font-bold" style={{ color: '#ffd0d8' }}>RDA Terms and Conditions</h2>
                <p className="text-sm mt-1" style={{ color: 'rgba(255,220,228,0.75)' }}>Effective date: March 18, 2026 | Version: {TERMS_VERSION}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsTermsOpen(false)}
                className="p-2 rounded-lg border transition-colors"
                style={{ borderColor: 'rgba(255,60,80,0.25)', color: 'rgba(255,210,220,0.82)' }}
                aria-label="Close terms"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {TERMS_POINTS.map((item) => (
                <section key={item.title} className="rounded-xl border p-3" style={{ borderColor: 'rgba(255,60,80,0.18)', background: 'rgba(255,255,255,0.03)' }}>
                  <h3 className="text-sm font-semibold mb-1" style={{ color: '#ffc2cc' }}>{item.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,230,235,0.88)' }}>{item.text}</p>
                </section>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button type="button" onClick={() => setIsTermsOpen(false)} className="btn-primary px-5 py-2">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 font-extrabold text-2xl mb-2" style={{ color: '#7E102C' }}>
            <TruckIcon className="w-8 h-8" />
            RDA
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#ffd0d8' }}>
            {otpSent ? 'Verify OTP' : 'Create your account'}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,220,228,0.8)' }}>
            {otpSent ? `Enter the 6-digit code sent to ${phone}` : 'Get started in minutes'}
          </p>
        </div>

        <div style={{ background: 'rgba(12,0,5,0.75)', border: '1px solid rgba(255,60,80,0.2)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }} className="rounded-2xl p-5 sm:p-7">
          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              {/* Role Selection */}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setRole('driver')}
                  className={`py-2.5 rounded-xl border-2 text-sm font-semibold transition-all`}
                  style={role === 'driver' ? { background: '#7E102C', color: '#fff', borderColor: '#7E102C' } : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,208,216,0.7)', borderColor: 'rgba(255,60,80,0.2)' }}>
                  I'm a Driver
                </button>
                <button type="button" onClick={() => setRole('owner')}
                  className={`py-2.5 rounded-xl border-2 text-sm font-semibold transition-all`}
                  style={role === 'owner' ? { background: '#7E102C', color: '#fff', borderColor: '#7E102C' } : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,208,216,0.7)', borderColor: 'rgba(255,60,80,0.2)' }}>
                  I'm an Owner
                </button>
              </div>

              {/* General Fields */}
              <div>
                <label className="label">Full Name</label>
                <input className="input" placeholder="Enter your full name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div>
                <label className="label">Mobile Number</label>
                <input type="tel" className="input" placeholder="e.g. +91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>

              {/* Conditional Fields */}
              {role === 'owner' ? (
                <div>
                  <label className="label">Transport Name</label>
                  <input className="input" placeholder="Enter transport / company name" value={transportName} onChange={(e) => setTransportName(e.target.value)} required />
                </div>
              ) : (
                <div>
                  <label className="label">License Number</label>
                  <input className="input" placeholder="Enter heavy vehicle license no." value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} required />
                </div>
              )}

              {/* Agreements */}
              <div className="rounded-xl border p-3" style={{ borderColor: 'rgba(255,60,80,0.22)', background: 'rgba(255,255,255,0.03)' }}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1"
                    required
                  />
                  <span className="text-sm leading-relaxed" style={{ color: 'rgba(255,220,228,0.9)' }}>
                    I agree to the{' '}
                    <button
                      type="button"
                      className="font-semibold underline"
                      style={{ color: '#ff9eb0' }}
                      onClick={() => setIsTermsOpen(true)}
                    >
                      Terms and Conditions
                    </button>
                    {' '}and the public{' '}
                    <Link to="/terms" className="font-semibold underline" style={{ color: '#ff9eb0' }}>
                      Terms page
                    </Link>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer mt-3">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    className="mt-1"
                    required
                  />
                  <span className="text-sm leading-relaxed" style={{ color: 'rgba(255,220,228,0.9)' }}>
                    I agree to the{' '}
                    <Link to="/privacy" className="font-semibold underline" style={{ color: '#ff9eb0' }}>
                      Privacy Policy
                    </Link>
                    {' '}and consent to data processing for account creation.
                  </span>
                </label>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? 'Sending OTP…' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="label">6-Digit OTP</label>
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
                  {loading ? 'Verifying…' : 'Verify & Register'}
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-center text-sm mt-5" style={{ color: 'rgba(255,220,228,0.8)' }}>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold hover:underline" style={{ color: '#7E102C' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
