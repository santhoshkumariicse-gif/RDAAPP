import { Link } from 'react-router-dom';
import { TruckIcon } from '@heroicons/react/24/outline';

export default function Footer() {
  return (
    <footer style={{ background: 'rgba(8,0,3,0.75)', borderTop: '1px solid rgba(255,60,80,0.15)', backdropFilter: 'blur(12px)', color: 'rgba(255,220,228,0.85)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 font-extrabold text-lg mb-3 tracking-tight" style={{ color: '#ff4060' }}>
              <TruckIcon className="w-6 h-6" />
              RDA
            </div>
            <p className="text-sm leading-relaxed">
              Connecting lorry owners with qualified, vetted HGV drivers across India.
              Fast, reliable, and fully tracked.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-semibold mb-3" style={{ color: '#fff' }}>Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="transition-colors hover:text-red-300">Home</Link></li>
              <li><Link to="/drivers" className="transition-colors hover:text-red-300">Find Drivers</Link></li>
              <li><Link to="/register" className="transition-colors hover:text-red-300">Register as Driver</Link></li>
              <li><Link to="/register" className="transition-colors hover:text-red-300">Register as Owner</Link></li>
            </ul>
          </div>

          {/* Info */}
          <div>
            <h3 className="font-semibold mb-3" style={{ color: '#fff' }}>Supported Licenses</h3>
            <ul className="space-y-1 text-sm">
              {['HGMV', 'MGV', 'Trailer', 'CEV', 'HazMat'].map((l) => (
                <li key={l} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: '#ff4060' }} />
                  {l}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 text-center text-xs" style={{ borderTop: '1px solid rgba(255,60,80,0.12)', color: 'rgba(255,150,160,0.4)' }}>
          © {new Date().getFullYear()} RDA. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
