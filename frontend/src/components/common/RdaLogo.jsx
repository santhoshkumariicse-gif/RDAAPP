import PropTypes from 'prop-types';

/**
 * RDA brand logo – SVG recreation of the official logo, adapted to the dark
 * crimson theme.  Pass a unique `id` whenever the logo appears more than once
 * on the same page to avoid SVG gradient-id collisions.
 *
 * Props:
 *   iconSize      – px size of the D-shaped icon square   (default 40)
 *   showText      – render "RDA" + subtitle text           (default true)
 *   showSubtitle  – render "ACTING DRIVER BOOKING APP"     (default true)
 *   id            – unique string to namespace gradient IDs (default 'rda')
 *   className     – extra class string on the wrapper div
 */
export default function RdaLogo({
  iconSize = 40,
  showText = true,
  showSubtitle = true,
  id = 'rda',
  className = '',
}) {
  const g1 = `${id}Grad1`;
  const g2 = `${id}Grad2`;
  const g3 = `${id}Grad3`;

  const textPx   = iconSize * 0.44;   // "RDA" font-size
  const subPx    = iconSize * 0.135;  // subtitle font-size (min 7px)
  const gap      = iconSize * 0.22;   // gap between icon and text

  return (
    <div
      className={`flex items-center ${className}`}
      style={{ gap, userSelect: 'none', lineHeight: 1 }}
    >
      {/* ── Icon ── */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Main body gradient – crimson theme */}
          <linearGradient id={g1} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%"   stopColor="#ff5070" />
            <stop offset="52%"  stopColor="#c8002a" />
            <stop offset="100%" stopColor="#4a000e" />
          </linearGradient>
          {/* Top-left highlight wash */}
          <linearGradient id={g2} x1="0" y1="0" x2="70" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0"   />
          </linearGradient>
          {/* Edge stroke glow */}
          <linearGradient id={g3} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%"   stopColor="#ff8099" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#a80028" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/*
          D-shaped background
          Rounded-rect on the left, smooth D-curve on the right
        */}
        <path
          d="M16,4 L50,4 Q96,4 96,50 Q96,96 50,96 L16,96 Q4,96 4,84 L4,16 Q4,4 16,4 Z"
          fill={`url(#${g1})`}
        />
        {/* Highlight wash */}
        <path
          d="M16,4 L50,4 Q96,4 96,50 Q96,96 50,96 L16,96 Q4,96 4,84 L4,16 Q4,4 16,4 Z"
          fill={`url(#${g2})`}
        />
        {/* Glowing edge stroke */}
        <path
          d="M16,4 L50,4 Q96,4 96,50 Q96,96 50,96 L16,96 Q4,96 4,84 L4,16 Q4,4 16,4 Z"
          fill="none"
          stroke={`url(#${g3})`}
          strokeWidth="2"
        />

        {/* ── Steering wheel outer ring ── */}
        <circle cx="47" cy="55" r="24" stroke="rgba(255,255,255,0.93)" strokeWidth="5" fill="none" />

        {/* ── Hub ── */}
        <circle cx="47" cy="55" r="5.5" fill="rgba(255,255,255,0.93)" />

        {/* ── Spokes (Y pattern) ── */}
        {/* top */}
        <line x1="47" y1="49.5" x2="47" y2="36" stroke="rgba(255,255,255,0.93)" strokeWidth="4.5" strokeLinecap="round" />
        {/* bottom-left */}
        <line x1="42.5" y1="59.5" x2="33" y2="73" stroke="rgba(255,255,255,0.93)" strokeWidth="4.5" strokeLinecap="round" />
        {/* bottom-right */}
        <line x1="51.5" y1="59.5" x2="61" y2="73" stroke="rgba(255,255,255,0.93)" strokeWidth="4.5" strokeLinecap="round" />

        {/* ── Swoosh arrow (curves from lower-left, round the wheel, up-right) ── */}
        <path
          d="M22,74 Q6,48 20,26 Q34,6 62,10"
          stroke="rgba(255,255,255,0.88)"
          strokeWidth="4.5"
          fill="none"
          strokeLinecap="round"
        />
        {/* Arrowhead */}
        <polygon points="62,10 50,7 57,20" fill="rgba(255,255,255,0.88)" />
      </svg>

      {/* ── Text ── */}
      {showText && (
        <div>
          <div style={{
            fontSize: textPx,
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: '-0.02em',
            lineHeight: 1,
            fontFamily: 'Inter, system-ui, sans-serif',
          }}>
            RDA
          </div>
          {showSubtitle && (
            <div style={{
              fontSize: Math.max(subPx, 7),
              letterSpacing: '0.18em',
              color: 'rgba(255,180,195,0.65)',
              marginTop: iconSize * 0.03,
              whiteSpace: 'nowrap',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}>
              ACTING DRIVER BOOKING APP
            </div>
          )}
        </div>
      )}
    </div>
    
  );
}

RdaLogo.propTypes = {
  iconSize: PropTypes.number,
  showText: PropTypes.bool,
  showSubtitle: PropTypes.bool,
  id: PropTypes.string,
  className: PropTypes.string,
};
