/**
 * Background component for the app's overall layout.
 * Extracted from App.jsx to keep the main routing file lean.
 */
export default function AppBackground() {
  return (
    <>
      {/* ── Base: deep near-black with subtle blue-black tint ── */}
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
          width: '60%', height: '200%',
          background: 'linear-gradient(95deg, #0d1018 0%, #080b12 60%, #050608 100%)',
          transform: 'rotate(-38deg)', transformOrigin: 'top left',
          opacity: 0.98,
        }} />

        {/* ── Additional metallic texture/noise overlay ── */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          opacity: 0.04, mixBlendMode: 'overlay',
        }} />
      </div>
    </>
  );
}
