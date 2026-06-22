import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useState } from 'react';

import Navbar from './components/common/Navbar';
import SplashScreen from './pages/SplashScreen';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import Chatbot from './components/common/Chatbot';
import SeoManager from './components/common/SeoManager';
import NotificationWrapper from './NotificationWrapper';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import SearchDrivers from './pages/SearchDrivers';
import DriverDashboard from './pages/DriverDashboard';
import OwnerDashboard from './pages/OwnerDashboard';
import BookingDetail from './pages/BookingDetail';
import AdminPanel from './pages/AdminPanel';
import NotFound from './pages/NotFound';
import DriverProfile from './pages/DriverProfile';
import BookDriver from './pages/BookDriver';
import Wallet from './pages/Wallet';
import TermsAndConditions from './pages/TermsAndConditions';
import PrivacyPolicy from './pages/PrivacyPolicy';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentCancel from './pages/PaymentCancel';
import NetworkConfig from './pages/NetworkConfig';

function App() {
  const { user } = useAuth();
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem('rda_splash_shown')
  );

  const handleSplashComplete = () => {
    sessionStorage.setItem('rda_splash_shown', '1');
    setShowSplash(false);
  };

  return (
    <div className="min-h-screen flex flex-col relative" style={{ background: 'transparent' }}>
      <SeoManager />

      {/* ── Splash screen – shown once per session ── */}
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {/* ── Base: deep near-black with subtle blue-black tint (matches image) ── */}
      <div aria-hidden="true" style={{
        position: 'fixed', inset: 0, zIndex: -10,
        background: 'linear-gradient(135deg, #080b10 0%, #06080d 40%, #0a0005 70%, #06000a 100%)',
      }} />

      {/* ── Diagonal metallic panel slabs ── */}
      <div aria-hidden="true" style={{
        position: 'fixed', inset: 0, zIndex: -9, overflow: 'hidden', pointerEvents: 'none',
      }}>

        {/* Far-left dark slab */}
        <div style={{
          position: 'absolute', top: '-40%', left: '-30%',
          width: '60%', height: '200%',
          background: 'linear-gradient(95deg, #0d1018 0%, #080b12 60%, #050608 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          opacity: 0.98,
        }} />

        {/* Second slab — slightly lighter charcoal */}
        <div style={{
          position: 'absolute', top: '-40%', left: '-2%',
          width: '55%', height: '200%',
          background: 'linear-gradient(95deg, #1a1e26 0%, #12151c 50%, #0d1018 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          opacity: 0.92,
        }} />

        {/* Third slab — medium dark, central mass */}
        <div style={{
          position: 'absolute', top: '-40%', left: '22%',
          width: '52%', height: '200%',
          background: 'linear-gradient(95deg, #0e1118 0%, #0a0d13 50%, #080b10 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          opacity: 0.95,
        }} />

        {/* Fourth slab — right-center, darker */}
        <div style={{
          position: 'absolute', top: '-40%', left: '42%',
          width: '50%', height: '200%',
          background: 'linear-gradient(95deg, #151820 0%, #0e1118 45%, #0a0c12 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          opacity: 0.95,
        }} />

        {/* Far-right slab — darkest panel */}
        <div style={{
          position: 'absolute', top: '-40%', left: '68%',
          width: '55%', height: '200%',
          background: 'linear-gradient(95deg, #1c2028 0%, #141720 50%, #0e1018 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          opacity: 0.97,
        }} />

        {/* ── Primary crimson glowing streak (main bright line in image) ── */}
        <div style={{
          position: 'absolute', top: '-20%', left: '32%',
          width: '5px', height: '180%',
          background: 'linear-gradient(180deg, transparent 0%, #ff1a44 15%, #ff0530 50%, #cc0028 80%, transparent 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          filter: 'blur(2px)', opacity: 1,
          animation: 'streakPulse 3s ease-in-out infinite alternate',
        }} />
        {/* White-hot core */}
        <div style={{
          position: 'absolute', top: '-20%', left: '32.15%',
          width: '1.5px', height: '180%',
          background: 'linear-gradient(180deg, transparent 5%, rgba(255,255,255,0.95) 30%, rgba(255,220,225,0.85) 60%, transparent 95%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          opacity: 0.8,
        }} />

        {/* ── Secondary dimmer red streak ── */}
        <div style={{
          position: 'absolute', top: '-20%', left: '56%',
          width: '3px', height: '180%',
          background: 'linear-gradient(180deg, transparent 0%, #a80020 20%, #e0002e 55%, #900018 80%, transparent 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          filter: 'blur(1.8px)', opacity: 0.75,
          animation: 'streakPulse 4.5s ease-in-out infinite alternate-reverse',
        }} />

        {/* ── Faint third streak (bottom-right corner glow in image) ── */}
        <div style={{
          position: 'absolute', top: '-20%', left: '76%',
          width: '2px', height: '180%',
          background: 'linear-gradient(180deg, transparent 30%, #c8001e 55%, #ff0028 70%, transparent 95%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          filter: 'blur(1.5px)', opacity: 0.55,
          animation: 'streakPulse 5s ease-in-out infinite alternate',
        }} />

        {/* Ambient red glow pools between slabs */}
        <div style={{
          position: 'absolute', top: '35%', left: '28%',
          width: '200px', height: '300px',
          background: 'radial-gradient(ellipse, rgba(200,0,40,0.18) 0%, transparent 70%)',
          transform: 'rotate(-38deg)',
          filter: 'blur(18px)',
        }} />
        <div style={{
          position: 'absolute', top: '50%', left: '52%',
          width: '160px', height: '250px',
          background: 'radial-gradient(ellipse, rgba(180,0,30,0.12) 0%, transparent 70%)',
          transform: 'rotate(-38deg)',
          filter: 'blur(14px)',
        }} />
      </div>

      {/* Subtle dark vignette to push edges darker (matches image corners) */}
      <div aria-hidden="true" style={{
        position: 'fixed', inset: 0, zIndex: -8, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(0,0,0,0.65) 100%)',
      }} />

      {/* ── RDA Watermark ── */}
      <div aria-hidden="true" style={{
        position: 'fixed', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%) rotate(-35deg)',
        fontSize: 'clamp(6rem, 22vw, 20rem)',
        fontWeight: 900, letterSpacing: '0.25em',
        color: 'rgba(255, 30, 60, 0.045)',
        pointerEvents: 'none', userSelect: 'none',
        zIndex: -8, whiteSpace: 'nowrap',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}>RDA</div>

      <Navbar />
      <main className="flex-1 relative" style={{ zIndex: 1 }}>
        <NotificationWrapper>
          <Routes>
            {/* Public */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={user ? <Navigate to={getDashboard(user.role)} replace /> : <Login />} />
            <Route path="/register" element={user ? <Navigate to={getDashboard(user.role)} replace /> : <Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/verify-email/:token" element={<VerifyEmail />} />
            <Route path="/terms" element={<TermsAndConditions />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/backend-setup" element={<NetworkConfig />} />
            <Route path="/drivers" element={<SearchDrivers />} />
            <Route path="/drivers/:id" element={<DriverProfile />} />
            <Route path="/book/:driverId" element={<BookDriver />} />

            {/* Driver routes */}
            <Route
              path="/driver/dashboard"
              element={
                <ProtectedRoute role="driver">
                  <DriverDashboard />
                </ProtectedRoute>
              }
            />

            {/* Owner routes */}
            <Route
              path="/owner/dashboard"
              element={
                <ProtectedRoute role="owner">
                  <OwnerDashboard />
                </ProtectedRoute>
              }
            />

            {/* Shared booking detail */}
            <Route
              path="/bookings/:id"
              element={
                <ProtectedRoute>
                  <BookingDetail />
                </ProtectedRoute>
              }
            />

            {/* Wallet and Payments – available to all authenticated users */}
            <Route
              path="/wallet"
              element={
                <ProtectedRoute>
                  <Wallet />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment-success"
              element={
                <ProtectedRoute>
                  <PaymentSuccess />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment-cancel"
              element={
                <ProtectedRoute>
                  <PaymentCancel />
                </ProtectedRoute>
              }
            />

            {/* Admin */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminPanel />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </NotificationWrapper>
      </main>
      <Footer />
      <Chatbot />
    </div>
  );
}

function getDashboard(role) {
  if (role === 'driver') return '/driver/dashboard';
  if (role === 'owner') return '/owner/dashboard';
  if (role === 'admin') return '/admin';
  return '/';
}

export default App;
