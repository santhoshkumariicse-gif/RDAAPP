import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearBackendConfig, deriveSocketUrlFromApiUrl, getBackendConfig, isPrivateBackendUrl, setBackendConfig } from '../services/runtimeConfig';

export default function NetworkConfig() {
  const navigate = useNavigate();
  const current = useMemo(() => getBackendConfig(), []);
  const [form, setForm] = useState({
    apiBaseUrl: current.apiBaseUrl,
    socketUrl: current.socketUrl,
  });
  const [saving, setSaving] = useState(false);

  const applySameHost = () => {
    const socketUrl = deriveSocketUrlFromApiUrl(form.apiBaseUrl);
    setForm((previous) => ({ ...previous, socketUrl }));
    toast.success('Socket URL updated from API URL');
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      setBackendConfig(form);
      toast.success('Backend settings saved. Reloading app...');
      window.setTimeout(() => window.location.reload(), 350);
    } catch {
      toast.error('Failed to save backend settings');
      setSaving(false);
    }
  };

  const handleClear = () => {
    clearBackendConfig();
    toast.success('Custom backend settings cleared');
    navigate('/');
    window.location.reload();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="rounded-[32px] p-6 md:p-10 glass-panel premium-border" style={{ background: 'rgba(12,0,5,0.8)' }}>
        <p className="text-xs uppercase tracking-[0.24em] font-black mb-3" style={{ color: '#ff6b86' }}>Backend setup</p>
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-4">Point the app at your cloud backend</h1>
        <p className="text-sm md:text-base mb-8" style={{ color: 'rgba(255,220,228,0.75)' }}>
          The APK can be installed successfully, but it still needs a reachable API URL to load bookings, drivers, wallets, and live updates.
          Enter the public endpoint here and the app will remember it on this device.
        </p>

        {isPrivateBackendUrl(form.apiBaseUrl) && (
          <div className="mb-6 rounded-2xl border px-4 py-3 text-sm" style={{ background: 'rgba(255, 196, 0, 0.08)', borderColor: 'rgba(255, 196, 0, 0.25)', color: '#ffd580' }}>
            The current URL looks private or local. That will only work on the same Wi-Fi network, not from anywhere.
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="label">API base URL</label>
            <input
              className="input"
              value={form.apiBaseUrl}
              onChange={(event) => setForm((previous) => ({ ...previous, apiBaseUrl: event.target.value }))}
              placeholder="https://api.yourdomain.com/api"
              autoComplete="off"
            />
            <p className="mt-2 text-xs" style={{ color: 'rgba(255,200,215,0.55)' }}>
              Use the full REST API path, including /api.
            </p>
          </div>

          <div>
            <label className="label">Socket URL</label>
            <input
              className="input"
              value={form.socketUrl}
              onChange={(event) => setForm((previous) => ({ ...previous, socketUrl: event.target.value }))}
              placeholder="https://api.yourdomain.com"
              autoComplete="off"
            />
            <p className="mt-2 text-xs" style={{ color: 'rgba(255,200,215,0.55)' }}>
              If your socket server runs on the same host as the API, you can use the helper button below.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={applySameHost} className="btn-secondary flex-1 py-3">
              Use API host for socket
            </button>
            <button type="button" onClick={handleClear} className="btn-secondary flex-1 py-3">
              Clear saved backend
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 py-3">
              {saving ? 'Saving…' : 'Save backend'}
            </button>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t" style={{ borderColor: 'rgba(255,60,80,0.14)' }}>
          <Link to="/login" className="text-sm font-semibold hover:underline" style={{ color: '#ff9eb0' }}>
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}