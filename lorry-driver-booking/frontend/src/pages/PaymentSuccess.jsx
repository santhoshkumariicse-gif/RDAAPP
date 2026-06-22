import { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircleIcon } from '@heroicons/react/24/outline';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const paymentId = searchParams.get('razorpay_payment_id');
  const navigate = useNavigate();

  useEffect(() => {
    if (paymentId) {
      toast.success('Payment completed successfully via Razorpay!');
    }
  }, [paymentId]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
      <CheckCircleIcon className="w-20 h-20 text-green-500 mb-4 mx-auto" />
      <h1 className="text-3xl font-bold text-white mb-2">Payment Successful</h1>
      <p className="text-gray-400 mb-6">Your transaction has been processed successfully by Razorpay.</p>
      <button onClick={() => navigate('/wallet')} className="btn-primary">
        Return to Wallet
      </button>
    </div>
  );
}
