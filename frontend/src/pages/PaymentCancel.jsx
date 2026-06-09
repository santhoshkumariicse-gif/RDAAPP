import { useNavigate } from 'react-router-dom';
import { XCircleIcon } from '@heroicons/react/24/outline';

export default function PaymentCancel() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
      <XCircleIcon className="w-20 h-20 text-red-500 mb-4 mx-auto" />
      <h1 className="text-3xl font-bold text-white mb-2">Payment Cancelled</h1>
      <p className="text-gray-400 mb-6">You cancelled the Razorpay payment process.</p>
      <button onClick={() => navigate('/wallet')} className="btn-secondary">
        Return to Wallet
      </button>
    </div>
  );
}
