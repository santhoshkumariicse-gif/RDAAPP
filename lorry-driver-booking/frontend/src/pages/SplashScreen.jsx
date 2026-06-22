import { useEffect, useState } from 'react';

/**
 * Full-screen preloader — dark cinematic theme matching the app.
 * Sequence:
 *   0 ms    → dark screen, content invisible + scaled down
 *   60 ms   → content springs in       (phase: 'visible')
 *   2 800 ms → fades out               (phase: 'out')
 *   3 400 ms → onComplete()
 */
export default function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState('enter');

  useEffect(() => {
    const t0 = setTimeout(() => setPhase('visible'), 60);
    const t1 = setTimeout(() => setPhase('out'),     2800);
    const t2 = setTimeout(onComplete,                3400);
    return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
  }, [onComplete]);

  const isOut     = phase === 'out';
  const isVisible = phase === 'visible';

  return (
    <div style={{
      position:       'fixed',
      inset:          0,
      zIndex:         9999,
      overflow:       'hidden',
      display:        'flex',
      flexDirection:  'column',
      alignItems:     'center',
      justifyContent: 'center',
      transition:     isOut ? 'opacity 0.6s ease' : 'none',
      opacity:        isOut ? 0 : 1,
      pointerEvents:  isOut ? 'none' : 'all',
    }}>

      {/* ── Dark base ── */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(135deg, #080b10 0%, #06080d 40%, #0a0005 70%, #06000a 100%)',
      }} />

      {/* ── Diagonal metallic slabs ── */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{ position:'absolute', top:'-40%', left:'-30%', width:'60%', height:'200%', background:'linear-gradient(95deg,#0d1018,#080b12,#050608)', transform:'rotate(-38deg)', transformOrigin:'top left', opacity:0.98 }} />
        <div style={{ position:'absolute', top:'-40%', left:'-2%',  width:'55%', height:'200%', background:'linear-gradient(95deg,#1a1e26,#12151c,#0d1018)', transform:'rotate(-38deg)', transformOrigin:'top left', opacity:0.92 }} />
        <div style={{ position:'absolute', top:'-40%', left:'22%',  width:'52%', height:'200%', background:'linear-gradient(95deg,#0e1118,#0a0d13,#080b10)', transform:'rotate(-38deg)', transformOrigin:'top left', opacity:0.95 }} />
        <div style={{ position:'absolute', top:'-40%', left:'42%',  width:'50%', height:'200%', background:'linear-gradient(95deg,#151820,#0e1118,#0a0c12)', transform:'rotate(-38deg)', transformOrigin:'top left', opacity:0.95 }} />
        <div style={{ position:'absolute', top:'-40%', left:'68%',  width:'55%', height:'200%', background:'linear-gradient(95deg,#1c2028,#141720,#0e1018)', transform:'rotate(-38deg)', transformOrigin:'top left', opacity:0.97 }} />

        {/* Primary crimson streak */}
        <div style={{ position:'absolute', top:'-20%', left:'32%', width:'5px', height:'180%', background:'linear-gradient(180deg,transparent 0%,#ff1a44 15%,#ff0530 50%,#cc0028 80%,transparent 100%)', transform:'rotate(-38deg)', transformOrigin:'top left', filter:'blur(2px)', opacity:1 }} />
        {/* White-hot core */}
        <div style={{ position:'absolute', top:'-20%', left:'32.15%', width:'1.5px', height:'180%', background:'linear-gradient(180deg,transparent 5%,rgba(255,255,255,0.95) 30%,rgba(255,220,225,0.85) 60%,transparent 95%)', transform:'rotate(-38deg)', transformOrigin:'top left', opacity:0.8 }} />
        {/* Secondary streak */}
        <div style={{ position:'absolute', top:'-20%', left:'56%', width:'3px', height:'180%', background:'linear-gradient(180deg,transparent,#a80020 20%,#e0002e 55%,#900018 80%,transparent)', transform:'rotate(-38deg)', transformOrigin:'top left', filter:'blur(1.8px)', opacity:0.7 }} />
        {/* Tertiary streak */}
        <div style={{ position:'absolute', top:'-20%', left:'76%', width:'2px', height:'180%', background:'linear-gradient(180deg,transparent 30%,#c8001e 55%,#ff0028 70%,transparent 95%)', transform:'rotate(-38deg)', transformOrigin:'top left', filter:'blur(1.5px)', opacity:0.5 }} />

        {/* Ambient red glow pools */}
        <div style={{ position:'absolute', top:'35%', left:'28%', width:200, height:300, background:'radial-gradient(ellipse,rgba(200,0,40,0.2) 0%,transparent 70%)', transform:'rotate(-38deg)', filter:'blur(18px)' }} />
        <div style={{ position:'absolute', top:'50%', left:'52%', width:160, height:250, background:'radial-gradient(ellipse,rgba(180,0,30,0.14) 0%,transparent 70%)', transform:'rotate(-38deg)', filter:'blur(14px)' }} />
      </div>

      {/* Vignette */}
      <div style={{ position:'absolute', inset:0, background:'radial-gradient(ellipse at 50% 50%,transparent 35%,rgba(0,0,0,0.72) 100%)', pointerEvents:'none' }} />

      {/* ── Logo + text – springs in ── */}
      <div style={{
        position:   'relative',
        display:    'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap:        0,
        transition: isOut
          ? 'opacity 0.5s ease, transform 0.5s ease'
          : 'opacity 0.75s cubic-bezier(0.34,1.56,0.64,1) 0.06s, transform 0.75s cubic-bezier(0.34,1.56,0.64,1) 0.06s',
        opacity:   isVisible ? 1 : 0,
        transform: isOut ? 'scale(1.08)' : isVisible ? 'scale(1)' : 'scale(0.65)',
      }}>

        {/* Ambient glow behind logo */}
        <div style={{
          position:'absolute', width:480, height:260,
          background:'radial-gradient(ellipse,rgba(200,0,50,0.32) 0%,transparent 70%)',
          filter:'blur(40px)', pointerEvents:'none', zIndex:-1,
        }} />

        {/* ── SVG logo – crimson/red theme ── */}
        <svg width="340" height="138" viewBox="0 0 520 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="pl_icon" x1="0" y1="0" x2="160" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%"  stopColor="#ff5070" />
              <stop offset="45%" stopColor="#c8002a" />
              <stop offset="100%" stopColor="#4a000e" />
            </linearGradient>
            <linearGradient id="pl_icon_hi" x1="0" y1="0" x2="90" y2="90" gradientUnits="userSpaceOnUse">
              <stop offset="0%"  stopColor="#ffffff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0"   />
            </linearGradient>
            <linearGradient id="pl_stroke" x1="0" y1="0" x2="160" y2="160" gradientUnits="userSpaceOnUse">
              <stop offset="0%"  stopColor="#ff8099" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#a80028" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* D-shape */}
          <path d="M16,4 L50,4 Q96,4 96,50 Q96,96 50,96 L16,96 Q4,96 4,84 L4,16 Q4,4 16,4 Z" fill="url(#pl_icon)" />
          <path d="M16,4 L50,4 Q96,4 96,50 Q96,96 50,96 L16,96 Q4,96 4,84 L4,16 Q4,4 16,4 Z" fill="url(#pl_icon_hi)" />
          <path d="M16,4 L50,4 Q96,4 96,50 Q96,96 50,96 L16,96 Q4,96 4,84 L4,16 Q4,4 16,4 Z" fill="none" stroke="url(#pl_stroke)" strokeWidth="2" />

          {/* Steering wheel */}
          <circle cx="50" cy="55" r="26" stroke="rgba(255,255,255,0.92)" strokeWidth="5.5" fill="none" />
          <circle cx="50" cy="55" r="6"  fill="rgba(255,255,255,0.92)" />
          <line x1="50" y1="49" x2="50" y2="34"  stroke="rgba(255,255,255,0.92)" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="45" y1="60" x2="35" y2="73"  stroke="rgba(255,255,255,0.92)" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="55" y1="60" x2="65" y2="73"  stroke="rgba(255,255,255,0.92)" strokeWidth="4.5" strokeLinecap="round" />

          {/* Swoosh */}
          <path d="M18,76 Q4,50 18,28 Q32,6 66,10" stroke="rgba(255,255,255,0.88)" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <polygon points="66,10 54,7 60,20" fill="rgba(255,255,255,0.88)" />

          {/* "RDA" */}
          <text x="116" y="84" fontFamily="Inter,Arial Black,sans-serif" fontWeight="900" fontSize="80" fill="#ffffff" letterSpacing="-1">RDA</text>

          {/* Subtitle */}
          <text x="116" y="116" fontFamily="Inter,Arial,sans-serif" fontWeight="500" fontSize="16" fill="rgba(255,180,195,0.6)" letterSpacing="3.2">ACTING DRIVER BOOKING APP</text>
        </svg>
      </div>

      {/* ── Tagline ── */}
      <div style={{
        position:      'absolute',
        bottom:        52,
        fontSize:      '0.62rem',
        letterSpacing: '0.28em',
        color:         'rgba(255,150,168,0.45)',
        fontFamily:    'Inter,sans-serif',
        transition:    'opacity 0.9s ease 0.5s',
        opacity:       isVisible ? 1 : 0,
      }}>
        INDIA'S TRUSTED HEAVY VEHICLE BOOKING PLATFORM
      </div>

      {/* ── Crimson progress bar ── */}
      <div style={{
        position:   'absolute',
        bottom:     0, left: 0,
        height:     3,
        background: 'linear-gradient(90deg,#a80028,#e0003a,#ff6080)',
        boxShadow:  '0 0 10px rgba(224,0,58,0.7)',
        transition: isVisible ? 'width 2.6s linear' : 'none',
        width:      isVisible ? '100%' : '0%',
      }} />
    </div>
  );
}


