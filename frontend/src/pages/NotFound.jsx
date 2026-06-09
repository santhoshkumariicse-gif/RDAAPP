import { Link } from 'react-router-dom';
import { TruckIcon } from '@heroicons/react/24/outline';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <TruckIcon className="w-20 h-20 mb-6" style={{ color: 'rgba(255,60,80,0.35)' }} />
      <h1 className="text-6xl font-extrabold mb-2" style={{ color: '#fff' }}>404</h1>
      <p className="text-xl mb-8" style={{ color: 'rgba(255,200,215,0.65)' }}>Page not found</p>
      <Link to="/" className="btn-primary px-8 py-2.5">Go Home</Link>
    </div>
  );
}
