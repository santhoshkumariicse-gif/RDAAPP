import { useState, useEffect, useCallback } from 'react';
import { walletAPI } from '../../services/api';
import toast from 'react-hot-toast';
import {
  WalletIcon,
  ArrowUpCircleIcon,
  ArrowDownCircleIcon,
  BanknotesIcon,
} from '@heroicons/react/24/outline';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export default function WalletSection() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal
  const [modal, setModal] = useState(null); // 'add' | 'withdraw'
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [walletRes, txnRes] = await Promise.all([
        walletAPI.getWallet(),
        walletAPI.getTransactions({ page: 1, limit: 5 }),
      ]);
      setWallet(walletRes.data.wallet);
      setTransactions(txnRes.data.transactions || []);
    } catch {
      toast.error('Failed to load wallet');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openModal = (type) => { setModal(type); setAmount(''); setDescription(''); };
  const closeModal = () => { setModal(null); setAmount(''); setDescription(''); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!num || num <= 0) { toast.error('Enter a valid amount'); return; }
    setSubmitting(true);
    try {
      if (modal === 'add') {
        const upiUrl = `upi://pay?pa=lorrybook@ybl&pn=Lorry%20Booking%20App&am=${num.toFixed(2)}&cu=INR&tn=${encodeURIComponent(description || 'Wallet top-up')}`;
        window.location.href = upiUrl; // Trigger UPI app redirect
        
        await walletAPI.addFunds(num, description || 'Wallet top-up');
        toast.success(`Redirecting to UPI... ₹${num.toFixed(2)} added!`);
      } else {
        await walletAPI.withdraw(num, description || 'Wallet withdrawal');
        toast.success(`₹${num.toFixed(2)} withdrawn!`);
      }
      closeModal();
      await fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transaction failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fmt = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n ?? 0);

  const fmtDate = (d) =>
    new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  if (loading) {
    return (
      <div className="card mt-6 py-8 flex items-center justify-center">
        <div className="spinner h-6 w-6" />
      </div>
    );
  }

  return (
    <>
      <div className="card mt-6 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2 mb-1">
          <WalletIcon className="w-5 h-5 text-red-400" />
          <h3 className="font-semibold text-base" style={{ color: '#fff' }}>Wallet</h3>
        </div>

        {/* Balance + action buttons */}
        <div
          className="rounded-xl px-5 py-4 flex items-center justify-between gap-4"
          style={{
            background: 'linear-gradient(135deg, rgba(180,0,30,0.22) 0%, rgba(80,0,20,0.38) 100%)',
            border: '1px solid rgba(255,60,80,0.22)',
          }}
        >
          <div>
            <p className="text-xs mb-0.5" style={{ color: 'rgba(255,180,190,0.6)' }}>Available Balance</p>
            <p className="text-2xl font-extrabold" style={{ color: '#ff4060' }}>{fmt(wallet?.balance)}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => openModal('add')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
              style={{ background: 'rgba(255,60,80,0.18)', border: '1px solid rgba(255,60,80,0.35)', color: '#ff8090' }}
            >
              <ArrowUpCircleIcon className="w-4 h-4" />
              Add
            </button>
            <button
              onClick={() => openModal('withdraw')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all"
              style={{ background: 'rgba(30,10,15,0.4)', border: '1px solid rgba(255,60,80,0.2)', color: 'rgba(255,180,190,0.7)' }}
            >
              <ArrowDownCircleIcon className="w-4 h-4" />
              Withdraw
            </button>
          </div>
        </div>

        {/* Recent transactions */}
        <div>
          <p className="text-xs font-medium mb-2" style={{ color: 'rgba(255,180,190,0.55)' }}>
            Recent Transactions
          </p>
          {transactions.length === 0 ? (
            <div className="flex flex-col items-center py-6" style={{ color: 'rgba(255,180,190,0.35)' }}>
              <BanknotesIcon className="w-8 h-8 mb-2" />
              <p className="text-xs">No transactions yet</p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {transactions.map((tx) => (
                <li
                  key={tx._id}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl"
                  style={{ background: 'rgba(255,60,80,0.05)', border: '1px solid rgba(255,60,80,0.08)' }}
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: tx.type === 'credit' ? 'rgba(0,200,100,0.12)' : 'rgba(255,60,80,0.12)' }}
                  >
                    {tx.type === 'credit'
                      ? <ArrowUpCircleIcon className="w-4 h-4" style={{ color: '#22c55e' }} />
                      : <ArrowDownCircleIcon className="w-4 h-4" style={{ color: '#ff4060' }} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate" style={{ color: 'rgba(255,230,235,0.85)' }}>
                      {tx.description}
                    </p>
                    <p className="text-xs" style={{ color: 'rgba(255,180,190,0.4)' }}>{fmtDate(tx.createdAt)}</p>
                  </div>
                  <span
                    className="text-xs font-bold flex-shrink-0"
                    style={{ color: tx.type === 'credit' ? '#22c55e' : '#ff4060' }}
                  >
                    {tx.type === 'credit' ? '+' : '-'}{fmt(tx.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6 space-y-4"
            style={{
              background: 'linear-gradient(135deg, #12060a 0%, #0d0408 100%)',
              border: '1px solid rgba(255,60,80,0.3)',
            }}
          >
            <h2 className="text-lg font-bold" style={{ color: 'rgba(255,230,235,0.97)' }}>
              {modal === 'add' ? 'Add Funds' : 'Withdraw Funds'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {modal === 'add' && (
                <div className="flex flex-wrap gap-2">
                  {QUICK_AMOUNTS.map((q) => (
                    <button
                      key={q} type="button" onClick={() => setAmount(String(q))}
                      className="text-xs px-3 py-1.5 rounded-full transition-all"
                      style={{
                        background: amount === String(q) ? 'rgba(255,60,80,0.3)' : 'rgba(255,60,80,0.1)',
                        border: `1px solid ${amount === String(q) ? 'rgba(255,60,80,0.6)' : 'rgba(255,60,80,0.2)'}`,
                        color: 'rgba(255,180,190,0.85)',
                      }}
                    >
                      ₹{q.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              )}
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(255,180,190,0.6)' }}>Amount (₹) *</label>
                <input
                  type="number" min="1" max={modal === 'withdraw' ? wallet?.balance : 100000}
                  step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00" required className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: 'rgba(255,60,80,0.07)', border: '1px solid rgba(255,60,80,0.25)', color: 'rgba(255,230,235,0.95)' }}
                />
                {modal === 'withdraw' && (
                  <p className="text-xs mt-1" style={{ color: 'rgba(255,180,190,0.4)' }}>Available: {fmt(wallet?.balance)}</p>
                )}
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(255,180,190,0.6)' }}>Note (optional)</label>
                <input
                  type="text" value={description} onChange={(e) => setDescription(e.target.value)}
                  placeholder={modal === 'add' ? 'e.g. Monthly top-up' : 'e.g. Bank transfer'}
                  maxLength={80} className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{ background: 'rgba(255,60,80,0.07)', border: '1px solid rgba(255,60,80,0.25)', color: 'rgba(255,230,235,0.95)' }}
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={closeModal}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                  style={{ background: 'rgba(255,60,80,0.08)', border: '1px solid rgba(255,60,80,0.15)', color: 'rgba(255,180,190,0.6)' }}>
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50"
                  style={{ background: 'rgba(200,0,40,0.7)', border: '1px solid rgba(255,60,80,0.4)', color: '#fff' }}>
                  {submitting ? 'Processing…' : modal === 'add' ? 'Add Funds' : 'Withdraw'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
