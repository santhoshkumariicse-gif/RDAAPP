import { useState, useEffect, useCallback } from 'react';
import { walletAPI, paymentAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  WalletIcon,
  ArrowUpCircleIcon,
  ArrowDownCircleIcon,
  ClockIcon,
  BanknotesIcon,
} from '@heroicons/react/24/outline';

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export default function Wallet() {
  const { user } = useAuth();
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [totalTxns, setTotalTxns] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [txnLoading, setTxnLoading] = useState(false);

  // Modal state
  const [modal, setModal] = useState(null); // 'add' | 'withdraw'
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchWallet = useCallback(async () => {
    try {
      const { data } = await walletAPI.getWallet();
      setWallet(data.wallet);
    } catch {
      toast.error('Failed to load wallet');
    }
  }, []);

  const fetchTransactions = useCallback(async (pg = 1) => {
    setTxnLoading(true);
    try {
      const { data } = await walletAPI.getTransactions({ page: pg, limit: 10 });
      setTransactions(data.transactions || []);
      setTotalTxns(data.total || 0);
      setPages(data.pages || 1);
      setPage(pg);
    } catch {
      toast.error('Failed to load transactions');
    } finally {
      setTxnLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchWallet(), fetchTransactions(1)]);
      setLoading(false);
    };
    init();
  }, [fetchWallet, fetchTransactions]);

  const openModal = (type) => {
    setModal(type);
    setAmount('');
    setDescription('');
  };

  const closeModal = () => {
    setModal(null);
    setAmount('');
    setDescription('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setSubmitting(true);
    try {
      if (modal === 'add') {
        await walletAPI.addFunds(numAmount, description || 'Wallet top-up');
        toast.success(`₹${numAmount.toFixed(2)} added to wallet successfully!`);
      } else if (modal === 'add-razorpay') {
        const { data } = await paymentAPI.createRazorpayPaymentLink({ amount: numAmount, currency: 'INR' });
        if (data.url) {
          window.location.href = data.url;
          return; // prevent close modal before redirect
        }
      } else {
        await walletAPI.withdraw(numAmount, description || 'Wallet withdrawal');
        toast.success(`₹${numAmount.toFixed(2)} withdrawn successfully!`);
      }
      closeModal();
      await Promise.all([fetchWallet(), fetchTransactions(1)]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transaction failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fmt = (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n ?? 0);

  const fmtDate = (d) =>
    new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-red-300 text-sm animate-pulse">Loading wallet…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <WalletIcon className="w-7 h-7 text-red-400" />
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'rgba(255,230,235,0.97)' }}>My Wallet</h1>
            <p className="text-xs" style={{ color: 'rgba(255,180,190,0.6)' }}>{user?.name} · {user?.role}</p>
          </div>
        </div>

        {/* Balance card */}
        <div
          className="rounded-2xl p-6"
          style={{
            background: 'linear-gradient(135deg, rgba(180,0,30,0.22) 0%, rgba(80,0,20,0.35) 100%)',
            border: '1px solid rgba(255,60,80,0.25)',
          }}
        >
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'rgba(255,180,190,0.6)' }}>
            Available Balance
          </p>
          <p className="text-4xl font-extrabold tracking-tight" style={{ color: '#ff4060' }}>
            {fmt(wallet?.balance)}
          </p>
          <p className="text-xs mt-1" style={{ color: 'rgba(255,180,190,0.5)' }}>
            {totalTxns} transaction{totalTxns !== 1 ? 's' : ''}
          </p>

          {/* Action buttons */}
          <div className="flex flex-col gap-3 mt-5">
            <div className="flex gap-3">
              <button
                onClick={() => openModal('add')}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all"
                style={{ background: 'rgba(255,60,80,0.18)', border: '1px solid rgba(255,60,80,0.35)', color: '#ff8090' }}
              >
                <ArrowUpCircleIcon className="w-5 h-5" />
                Add Funds
              </button>
              <button
                onClick={() => openModal('add-razorpay')}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all"
                style={{ background: 'rgba(99,91,255,0.18)', border: '1px solid rgba(99,91,255,0.35)', color: '#8882ff' }}
              >
                Top up with Razorpay
              </button>
            </div>
            <button
              onClick={() => openModal('withdraw')}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all"
              style={{ background: 'rgba(30,10,15,0.4)', border: '1px solid rgba(255,60,80,0.2)', color: 'rgba(255,180,190,0.75)' }}
            >
              <ArrowDownCircleIcon className="w-5 h-5" />
              Withdraw
            </button>
          </div>
        </div>

        {/* Transactions */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{ border: '1px solid rgba(255,60,80,0.15)', background: 'rgba(10,0,4,0.55)' }}
        >
          <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: '1px solid rgba(255,60,80,0.1)' }}>
            <ClockIcon className="w-4 h-4 text-red-400/60" />
            <h2 className="text-sm font-semibold" style={{ color: 'rgba(255,230,235,0.85)' }}>Transaction History</h2>
            <span className="ml-auto text-xs" style={{ color: 'rgba(255,180,190,0.45)' }}>{totalTxns} total</span>
          </div>

          {txnLoading ? (
            <div className="py-12 text-center text-sm text-red-300/50 animate-pulse">Loading…</div>
          ) : transactions.length === 0 ? (
            <div className="py-12 text-center">
              <BanknotesIcon className="w-10 h-10 mx-auto mb-3 text-red-900/40" />
              <p className="text-sm" style={{ color: 'rgba(255,180,190,0.45)' }}>No transactions yet</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,180,190,0.3)' }}>Add funds to get started</p>
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'rgba(255,60,80,0.08)' }}>
              {transactions.map((tx) => (
                <li key={tx._id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-red-950/10 transition-colors">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{
                      background: tx.type === 'credit' ? 'rgba(0,200,100,0.12)' : 'rgba(255,60,80,0.12)',
                    }}
                  >
                    {tx.type === 'credit' ? (
                      <ArrowUpCircleIcon className="w-5 h-5" style={{ color: '#22c55e' }} />
                    ) : (
                      <ArrowDownCircleIcon className="w-5 h-5" style={{ color: '#ff4060' }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'rgba(255,230,235,0.9)' }}>
                      {tx.description}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(255,180,190,0.45)' }}>
                      {fmtDate(tx.createdAt)} · Balance after: {fmt(tx.balanceAfter)}
                    </p>
                  </div>
                  <span
                    className="text-sm font-bold flex-shrink-0"
                    style={{ color: tx.type === 'credit' ? '#22c55e' : '#ff4060' }}
                  >
                    {tx.type === 'credit' ? '+' : '-'}{fmt(tx.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-center gap-4 px-5 py-3" style={{ borderTop: '1px solid rgba(255,60,80,0.1)' }}>
              <button
                disabled={page <= 1}
                onClick={() => fetchTransactions(page - 1)}
                className="text-xs px-3 py-1.5 rounded-lg disabled:opacity-30"
                style={{ background: 'rgba(255,60,80,0.1)', color: 'rgba(255,180,190,0.8)' }}
              >
                ← Prev
              </button>
              <span className="text-xs" style={{ color: 'rgba(255,180,190,0.5)' }}>
                Page {page} of {pages}
              </span>
              <button
                disabled={page >= pages}
                onClick={() => fetchTransactions(page + 1)}
                className="text-xs px-3 py-1.5 rounded-lg disabled:opacity-30"
                style={{ background: 'rgba(255,60,80,0.1)', color: 'rgba(255,180,190,0.8)' }}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal overlay */}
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
              {modal === 'add' ? 'Add Funds' : modal === 'add-razorpay' ? 'Pay with Razorpay' : 'Withdraw Funds'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Quick-amount chips (add only) */}
              {(modal === 'add' || modal === 'add-razorpay') && (
                <div className="flex flex-wrap gap-2">
                  {QUICK_AMOUNTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setAmount(String(q))}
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
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(255,180,190,0.6)' }}>
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  max={modal === 'withdraw' ? wallet?.balance : 100000}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{
                    background: 'rgba(255,60,80,0.07)',
                    border: '1px solid rgba(255,60,80,0.25)',
                    color: 'rgba(255,230,235,0.95)',
                  }}
                />
                {modal === 'withdraw' && (
                  <p className="text-xs mt-1" style={{ color: 'rgba(255,180,190,0.4)' }}>
                    Available: {fmt(wallet?.balance)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(255,180,190,0.6)' }}>
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={(modal === 'add' || modal === 'add-stripe') ? 'e.g. Monthly top-up' : 'e.g. Bank transfer'}
                  maxLength={80}
                  className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                  style={{
                    background: 'rgba(255,60,80,0.07)',
                    border: '1px solid rgba(255,60,80,0.25)',
                    color: 'rgba(255,230,235,0.95)',
                  }}
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium"
                  style={{ background: 'rgba(255,60,80,0.08)', border: '1px solid rgba(255,60,80,0.15)', color: 'rgba(255,180,190,0.6)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                  style={{ background: modal === 'add-stripe' ? 'rgba(99,91,255,0.7)' : 'rgba(200,0,40,0.7)', border: modal === 'add-stripe' ? '1px solid rgba(99,91,255,0.4)' : '1px solid rgba(255,60,80,0.4)', color: '#fff' }}
                >
                  {submitting ? 'Processing…' : (modal === 'add' || modal === 'add-stripe') ? 'Add Funds' : 'Withdraw'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
