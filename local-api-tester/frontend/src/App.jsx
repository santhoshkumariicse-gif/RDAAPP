import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, Save, Trash2, Plus, X, Sun, Moon, Database, 
  Terminal, ShieldCheck, Copy, Check, Info, AlertTriangle, RefreshCw
} from 'lucide-react';

// Default target mock URLs
const MOCK_USERS_URL = 'http://localhost:5000/mock/users';
const MOCK_ORDERS_URL = 'http://localhost:5000/mock/orders';

export default function App() {
  // Theme state
  const [isDark, setIsDark] = useState(true);

  // Request form state
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState(MOCK_USERS_URL);
  const [headers, setHeaders] = useState([{ key: 'Authorization', value: 'Bearer mock-token' }]);
  const [reqBody, setReqBody] = useState('{\n  "name": "Local Test User",\n  "role": "driver"\n}');

  // Saved requests & History logs state
  const [savedRequests, setSavedRequests] = useState([]);
  const [consoleLogs, setConsoleLogs] = useState([]);

  // Active tab state for Request Config ('headers', 'body')
  const [reqActiveTab, setReqActiveTab] = useState('headers');

  // Response state
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Editor JSON error helper state
  const [jsonError, setJsonError] = useState(null);

  // Initial setup: Load theme and saved requests from localStorage
  useEffect(() => {
    // Set theme class
    const savedTheme = localStorage.getItem('api_tester_theme');
    const dark = savedTheme !== 'light';
    setIsDark(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Load saved requests
    const localSaved = localStorage.getItem('api_tester_saved_requests');
    if (localSaved) {
      try {
        setSavedRequests(JSON.parse(localSaved));
      } catch (e) {
        console.error('Failed to parse saved requests', e);
      }
    } else {
      // Default presets
      const defaultPresets = [
        {
          id: 'preset-users',
          name: 'GET Mock Users',
          method: 'GET',
          url: MOCK_USERS_URL,
          headers: [],
          body: ''
        },
        {
          id: 'preset-orders',
          name: 'GET Mock Orders',
          method: 'GET',
          url: MOCK_ORDERS_URL,
          headers: [],
          body: ''
        }
      ];
      setSavedRequests(defaultPresets);
      localStorage.setItem('api_tester_saved_requests', JSON.stringify(defaultPresets));
    }

    addConsoleLog('info', 'Local API Tester initialized. Ready to execute requests.');
  }, []);

  // Sync theme to document element
  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    localStorage.setItem('api_tester_theme', nextDark ? 'dark' : 'light');
    if (nextDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Helper to add log entries
  const addConsoleLog = (type, message) => {
    const time = new Date().toLocaleTimeString();
    setConsoleLogs(prev => [{ id: Date.now() + Math.random(), type, message, time }, ...prev]);
  };

  // Request Body JSON check
  const handleBodyChange = (value) => {
    setReqBody(value);
    if (!value.trim()) {
      setJsonError(null);
      return;
    }
    try {
      JSON.parse(value);
      setJsonError(null);
    } catch (e) {
      setJsonError(e.message);
    }
  };

  // Send request via the local proxy
  const handleSendRequest = async () => {
    if (!url.trim()) {
      addConsoleLog('error', 'URL is empty. Cannot execute request.');
      return;
    }

    setLoading(true);
    setResponse(null);
    addConsoleLog('request', `Sending ${method} request to ${url}`);

    // Build headers object
    const headersObj = {};
    headers.forEach(h => {
      if (h.key.trim()) {
        headersObj[h.key] = h.value;
      }
    });

    // Parse body if applicable
    let parsedBody = null;
    if (['POST', 'PUT', 'PATCH'].includes(method) && reqBody.trim()) {
      try {
        parsedBody = JSON.parse(reqBody);
      } catch (e) {
        addConsoleLog('error', `JSON Body Error: ${e.message}`);
        setLoading(false);
        return;
      }
    }

    try {
      // Send request to our Express proxy server (/api-proxy/proxy)
      const res = await fetch('/api-proxy/proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          method,
          url,
          headers: headersObj,
          body: parsedBody
        })
      });

      const result = await res.json();

      if (result.success) {
        setResponse({
          status: result.status,
          statusText: result.statusText,
          headers: result.headers,
          data: result.data,
          duration: result.duration
        });
        addConsoleLog('success', `Received response with status ${result.status} in ${result.duration}ms`);
      } else {
        setResponse({
          status: result.status || 500,
          statusText: 'Error',
          headers: {},
          data: result.details || { error: result.error },
          duration: result.duration || 0
        });
        addConsoleLog('error', `Proxy failed: ${result.error}`);
      }
    } catch (err) {
      addConsoleLog('error', `Network Error connecting to Proxy Server: ${err.message}`);
      setResponse({
        status: 500,
        statusText: 'Proxy Offline',
        headers: {},
        data: { error: 'Failed to connect to proxy backend on http://localhost:5000. Is it running?' },
        duration: 0
      });
    } finally {
      setLoading(false);
    }
  };

  // Header handlers
  const handleAddHeader = () => {
    setHeaders([...headers, { key: '', value: '' }]);
  };

  const handleRemoveHeader = (index) => {
    const copy = [...headers];
    copy.splice(index, 1);
    setHeaders(copy);
  };

  const handleHeaderChange = (index, field, value) => {
    const copy = [...headers];
    copy[index][field] = value;
    setHeaders(copy);
  };

  // Copy response data to clipboard
  const handleCopyResponse = () => {
    if (!response) return;
    navigator.clipboard.writeText(JSON.stringify(response.data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Save current request to localStorage
  const handleSaveRequest = () => {
    const name = prompt('Enter a name for this request config:');
    if (!name || !name.trim()) return;

    const newRequest = {
      id: 'req-' + Date.now(),
      name: name.trim(),
      method,
      url,
      headers: headers.filter(h => h.key.trim()),
      body: reqBody
    };

    const nextSaved = [...savedRequests, newRequest];
    setSavedRequests(nextSaved);
    localStorage.setItem('api_tester_saved_requests', JSON.stringify(nextSaved));
    addConsoleLog('success', `Saved request configuration: "${name}"`);
  };

  // Load a saved request
  const handleLoadRequest = (req) => {
    setMethod(req.method);
    setUrl(req.url);
    setHeaders(req.headers.length > 0 ? [...req.headers] : [{ key: '', value: '' }]);
    setReqBody(req.body || '');
    addConsoleLog('info', `Loaded request config: "${req.name}"`);
  };

  // Delete a saved request
  const handleDeleteRequest = (id, e) => {
    e.stopPropagation();
    const nextSaved = savedRequests.filter(req => req.id !== id);
    setSavedRequests(nextSaved);
    localStorage.setItem('api_tester_saved_requests', JSON.stringify(nextSaved));
    addConsoleLog('info', 'Deleted request configuration.');
  };

  // Get color code badge classes based on HTTP response status
  const getStatusClass = (status) => {
    if (status >= 200 && status < 300) return 'bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20';
    if (status >= 300 && status < 400) return 'bg-amber-500/10 text-amber-500 dark:bg-amber-500/20';
    return 'bg-rose-500/10 text-rose-500 dark:bg-rose-500/20';
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden font-sans bg-dominant-light text-secondary-textLight dark:bg-dominant-dark dark:text-secondary-textDark">
      
      {/* ─── SIDEBAR ─── */}
      <aside className="w-80 border-r border-secondary-borderLight dark:border-secondary-borderDark flex flex-col glass z-10">
        {/* Brand */}
        <div className="p-5 border-b border-secondary-borderLight dark:border-secondary-borderDark flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-accent to-accent/90 flex items-center justify-center shadow-lg shadow-accent/20">
              <RefreshCw className="h-5 w-5 text-white animate-spin-slow" />
            </div>
            <div>
              <h1 className="font-extrabold tracking-tight text-lg text-secondary-textLight dark:text-secondary-textDark leading-none">Local API</h1>
              <span className="text-[10px] uppercase font-bold tracking-widest text-secondary-mutedLight dark:text-secondary-mutedDark">Request Sandbox</span>
            </div>
          </div>
          <button 
            onClick={toggleTheme}
            className="p-2 hover:bg-secondary-borderLight dark:hover:bg-secondary-borderDark rounded-xl border border-secondary-borderLight dark:border-secondary-borderDark transition-colors"
            title="Toggle theme"
          >
            {isDark ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5 text-secondary-mutedLight dark:text-secondary-mutedDark" />}
          </button>
        </div>

        {/* Saved Requests Section */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-widest text-secondary-mutedLight dark:text-secondary-mutedDark flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" /> Saved Configurations
            </span>
          </div>

          <div className="space-y-1.5">
            {savedRequests.map((req) => (
              <div
                key={req.id}
                onClick={() => handleLoadRequest(req)}
                className="group flex items-center justify-between p-3 rounded-xl border border-secondary-borderLight/30 dark:border-secondary-borderDark/40 bg-secondary-panelLight/40 dark:bg-secondary-panelDark/40 hover:bg-secondary-panelLight dark:hover:bg-secondary-panelDark/90 hover:border-secondary-borderLight dark:hover:border-secondary-borderDark cursor-pointer transition-all duration-200"
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded leading-none ${
                    req.method === 'GET' ? 'bg-emerald-500/10 text-emerald-500' :
                    req.method === 'POST' ? 'bg-sky-500/10 text-sky-500' :
                    req.method === 'PUT' ? 'bg-amber-500/10 text-amber-500' :
                    'bg-accent/10 text-accent'
                  }`}>
                    {req.method}
                  </span>
                  <span className="text-xs font-semibold truncate text-secondary-textLight dark:text-secondary-textDark group-hover:text-slate-900 dark:group-hover:text-white">
                    {req.name}
                  </span>
                </div>
                <button
                  onClick={(e) => handleDeleteRequest(req.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-secondary-borderLight/50 dark:hover:bg-secondary-borderDark text-secondary-mutedLight dark:text-secondary-mutedDark hover:text-accent rounded-lg transition-all"
                  title="Delete saved configuration"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            {savedRequests.length === 0 && (
              <div className="text-center p-6 border border-dashed border-secondary-borderLight dark:border-secondary-borderDark rounded-xl text-secondary-mutedLight dark:text-secondary-mutedDark">
                <Info className="h-6 w-6 mx-auto mb-2 opacity-50" />
                <span className="text-xs">No saved configurations. Use the "Save" button to save yours.</span>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Info footer */}
        <div className="p-4 bg-secondary-borderLight/30 dark:bg-secondary-panelDark/30 border-t border-secondary-borderLight dark:border-secondary-borderDark text-[11px] text-secondary-mutedLight dark:text-secondary-mutedDark space-y-1">
          <div className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>Proxy Running on: <strong className="text-secondary-textLight dark:text-secondary-textDark">Port 5000</strong></span>
          </div>
          <div>React App listening on: <strong className="text-secondary-textLight dark:text-secondary-textDark">Port 3000</strong></div>
        </div>
      </aside>

      {/* ─── MAIN APP AREA ─── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Request Input Panel */}
        <header className="p-5 bg-secondary-panelLight dark:bg-secondary-panelDark border-b border-secondary-borderLight dark:border-secondary-borderDark flex flex-col gap-4 glow-rose">
          {/* Main Action Bar */}
          <div className="flex gap-2">
            {/* Method Select */}
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="bg-secondary-borderLight/40 dark:bg-secondary-borderDark/40 border-none font-bold text-sm px-4 rounded-xl text-secondary-textLight dark:text-secondary-textDark cursor-pointer focus:ring-2 focus:ring-accent focus:outline-none transition-all"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
              <option value="PATCH">PATCH</option>
            </select>

            {/* Target URL Input */}
            <div className="flex-1 relative">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter request URL (e.g. http://localhost:5002/api/health)..."
                className="w-full bg-secondary-borderLight/40 dark:bg-secondary-borderDark/40 border-none px-4 py-3 rounded-xl text-sm placeholder:text-secondary-mutedLight dark:placeholder:text-secondary-mutedDark font-semibold focus:ring-2 focus:ring-accent focus:outline-none transition-all"
              />
            </div>

            {/* Save Button */}
            <button
              onClick={handleSaveRequest}
              className="px-4 py-3 rounded-xl border border-secondary-borderLight dark:border-secondary-borderDark hover:bg-secondary-borderLight/55 dark:hover:bg-secondary-borderDark/55 font-semibold text-sm flex items-center gap-1.5 transition-colors"
              title="Save Request Configuration"
            >
              <Save className="h-4 w-4" /> Save
            </button>

            {/* Send Request Button */}
            <button
              onClick={handleSendRequest}
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-accent/90 hover:from-accent/90 hover:to-accent/80 text-white font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-accent/20 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] transition-all duration-150"
            >
              {loading ? (
                <div className="h-4.5 w-4.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-white" />
              )}
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </header>

        {/* Split Editor / Response Panel */}
        <section className="flex-1 flex overflow-hidden">
          
          {/* Request Configuration Panel (Headers & Body) */}
          <div className="w-1/2 flex flex-col border-r border-secondary-borderLight dark:border-secondary-borderDark overflow-y-auto">
            {/* Config Tabs */}
            <div className="flex border-b border-secondary-borderLight dark:border-secondary-borderDark px-4 bg-secondary-borderLight/30 dark:bg-secondary-panelDark/30">
              <button
                onClick={() => setReqActiveTab('headers')}
                className={`py-3 px-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-colors ${
                  reqActiveTab === 'headers' 
                    ? 'border-accent text-accent' 
                    : 'border-transparent text-secondary-mutedLight dark:text-secondary-mutedDark hover:text-secondary-textLight dark:hover:text-secondary-textDark'
                }`}
              >
                Headers ({headers.length})
              </button>
              <button
                onClick={() => setReqActiveTab('body')}
                className={`py-3 px-4 font-bold text-xs uppercase tracking-wider border-b-2 transition-colors ${
                  reqActiveTab === 'body' 
                    ? 'border-accent text-accent' 
                    : 'border-transparent text-secondary-mutedLight dark:text-secondary-mutedDark hover:text-secondary-textLight dark:hover:text-secondary-textDark'
                }`}
              >
                Request Body {['POST', 'PUT', 'PATCH'].includes(method) && <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent ml-1"></span>}
              </button>
            </div>

            <div className="flex-1 p-5">
              {/* HEADERS CONFIG TAB */}
              {reqActiveTab === 'headers' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-secondary-mutedLight dark:text-secondary-mutedDark">Request Headers</span>
                    <button
                      onClick={handleAddHeader}
                      className="px-2.5 py-1.5 text-xs font-bold bg-secondary-borderLight/40 dark:bg-secondary-borderDark/40 hover:bg-secondary-borderLight/80 dark:hover:bg-secondary-borderDark/80 rounded-lg text-secondary-textLight dark:text-secondary-textDark flex items-center gap-1 transition-all"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Header
                    </button>
                  </div>

                  <div className="space-y-2">
                    {headers.map((h, i) => (
                      <div key={i} className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Header Key (e.g. Content-Type)"
                          value={h.key}
                          onChange={(e) => handleHeaderChange(i, 'key', e.target.value)}
                          className="w-1/2 bg-secondary-borderLight/40 dark:bg-secondary-borderDark/40 border-none px-3.5 py-2.5 rounded-lg text-xs placeholder:text-secondary-mutedLight dark:placeholder:text-secondary-mutedDark focus:outline-none focus:ring-1.5 focus:ring-accent/50"
                        />
                        <input
                          type="text"
                          placeholder="Value"
                          value={h.value}
                          onChange={(e) => handleHeaderChange(i, 'value', e.target.value)}
                          className="flex-1 bg-secondary-borderLight/40 dark:bg-secondary-borderDark/40 border-none px-3.5 py-2.5 rounded-lg text-xs placeholder:text-secondary-mutedLight dark:placeholder:text-secondary-mutedDark focus:outline-none focus:ring-1.5 focus:ring-accent/50"
                        />
                        <button
                          onClick={() => handleRemoveHeader(i)}
                          className="p-2.5 text-secondary-mutedLight dark:text-secondary-mutedDark hover:text-accent hover:bg-secondary-borderLight/50 dark:hover:bg-secondary-borderDark rounded-lg transition-all"
                          title="Remove Header"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {headers.length === 0 && (
                      <div className="text-center py-6 text-xs text-secondary-mutedLight dark:text-secondary-mutedDark">
                        No custom headers added. Standard JSON headers will be set by default.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* REQUEST BODY TAB */}
              {reqActiveTab === 'body' && (
                <div className="h-full flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-secondary-mutedLight dark:text-secondary-mutedDark">JSON Request Body</span>
                    {jsonError ? (
                      <span className="text-[10px] font-bold text-accent flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> Malformed JSON
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Valid JSON
                      </span>
                    )}
                  </div>
                  
                  {/* Warning if Method is GET */}
                  {!['POST', 'PUT', 'PATCH'].includes(method) && (
                    <div className="mb-3 p-3 bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/10 rounded-xl text-[11px] text-amber-500 flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Note: A request body is configured, but standard HTTP practice ignores bodies on {method} requests.</span>
                    </div>
                  )}

                  <textarea
                    value={reqBody}
                    onChange={(e) => handleBodyChange(e.target.value)}
                    className="flex-1 w-full bg-secondary-borderLight/40 dark:bg-secondary-panelDark/80 border-none font-mono text-xs p-4 rounded-xl focus:outline-none focus:ring-1.5 focus:ring-accent/50 resize-none min-h-[250px]"
                    placeholder="{\n  &quot;key&quot;: &quot;value&quot;\n}"
                  />
                  {jsonError && (
                    <div className="mt-2 p-2.5 bg-accent/10 text-accent font-mono text-[10px] rounded-lg">
                      {jsonError}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Response Viewer Panel */}
          <div className="w-1/2 flex flex-col bg-secondary-panelLight dark:bg-secondary-panelDark/20 overflow-y-auto">
            {/* Headers / Details banner */}
            <div className="flex items-center justify-between border-b border-secondary-borderLight dark:border-secondary-borderDark p-4 bg-secondary-borderLight/30 dark:bg-secondary-panelDark/30">
              <span className="text-xs font-bold text-secondary-mutedLight dark:text-secondary-mutedDark uppercase tracking-wider">HTTP Response</span>
              {response && (
                <div className="flex items-center gap-3">
                  {/* Status Badge */}
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${getStatusClass(response.status)}`}>
                    {response.status} {response.statusText}
                  </span>
                  {/* Duration */}
                  <span className="text-xs font-semibold text-secondary-mutedLight dark:text-secondary-mutedDark bg-secondary-borderLight/40 dark:bg-secondary-borderDark/40 px-2 py-1 rounded-lg">
                    {response.duration} ms
                  </span>
                  {/* Copy Button */}
                  <button
                    onClick={handleCopyResponse}
                    className="p-1.5 hover:bg-secondary-borderLight dark:hover:bg-secondary-borderDark text-secondary-mutedLight dark:text-secondary-mutedDark hover:text-secondary-textLight dark:hover:text-secondary-textDark rounded-lg flex items-center gap-1 transition-all"
                    title="Copy response body"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    <span className="text-xs font-bold">{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 p-5 flex flex-col">
              {response ? (
                <div className="flex-1 flex flex-col">
                  {/* Response Body Viewer */}
                  <div className="flex-1 w-full bg-secondary-borderLight/40 dark:bg-secondary-panelDark/80 font-mono text-xs p-4 rounded-xl overflow-auto select-text min-h-[300px]">
                    <pre className="text-secondary-textLight dark:text-emerald-400/90 whitespace-pre-wrap break-all">
                      {JSON.stringify(response.data, null, 2)}
                    </pre>
                  </div>
                  
                  {/* Response Headers Details */}
                  {response.headers && Object.keys(response.headers).length > 0 && (
                    <div className="mt-4">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-secondary-mutedLight dark:text-secondary-mutedDark block mb-2">Response Headers</span>
                      <div className="max-h-40 overflow-y-auto border border-secondary-borderLight dark:border-secondary-borderDark rounded-xl divide-y divide-secondary-borderLight/30 dark:divide-secondary-borderDark/40 text-xs">
                        {Object.entries(response.headers).map(([key, val]) => (
                          <div key={key} className="p-2.5 flex items-center justify-between">
                            <span className="font-bold text-secondary-mutedLight dark:text-secondary-mutedDark">{key}</span>
                            <span className="font-medium text-secondary-textLight dark:text-secondary-textDark text-right shrink-0">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-secondary-mutedLight dark:text-secondary-mutedDark border-2 border-dashed border-secondary-borderLight dark:border-secondary-borderDark/60 rounded-xl">
                  {loading ? (
                    <div className="space-y-3">
                      <div className="h-8 w-8 mx-auto rounded-full border-4 border-accent border-t-transparent animate-spin" />
                      <div className="text-xs font-semibold">Executing target endpoint request...</div>
                    </div>
                  ) : (
                    <div className="max-w-xs space-y-2">
                      <Play className="h-10 w-10 mx-auto text-secondary-mutedLight/40 dark:text-secondary-mutedDark/40 animate-pulse" />
                      <h3 className="font-bold text-secondary-textLight dark:text-secondary-textDark text-sm">Send a Request</h3>
                      <p className="text-xs">Configure the URL and method, then click "Send Request" to fetch and format target API responses.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ─── DEBUG CONSOLE PANEL ─── */}
        <footer className="h-56 border-t border-secondary-borderLight dark:border-secondary-borderDark flex flex-col bg-secondary-panelLight/50 dark:bg-secondary-panelDark/40">
          <div className="flex items-center justify-between px-5 py-2.5 border-b border-secondary-borderLight dark:border-secondary-borderDark bg-secondary-borderLight/30 dark:bg-secondary-panelDark/30">
            <span className="text-xs font-bold text-secondary-mutedLight dark:text-secondary-mutedDark flex items-center gap-1.5 uppercase tracking-wider">
              <Terminal className="h-4 w-4" /> Logger / Console Outputs
            </span>
            <button
              onClick={() => {
                setConsoleLogs([]);
                addConsoleLog('info', 'Console logs cleared.');
              }}
              className="text-xs font-bold hover:underline text-secondary-mutedLight dark:text-secondary-mutedDark hover:text-secondary-textLight dark:hover:text-secondary-textDark"
            >
              Clear Logs
            </button>
          </div>

          <div className="flex-1 p-4 overflow-y-auto font-mono text-[11px] space-y-1.5 bg-slate-950 text-slate-300">
            {consoleLogs.map((log) => (
              <div key={log.id} className="flex gap-2">
                <span className="text-slate-500 shrink-0 select-none">[{log.time}]</span>
                <span className={`font-bold shrink-0 uppercase select-none ${
                  log.type === 'error' ? 'text-accent' :
                  log.type === 'success' ? 'text-emerald-500' :
                  log.type === 'request' ? 'text-sky-500' :
                  'text-amber-500'
                }`}>
                  [{log.type}]
                </span>
                <span className="whitespace-pre-wrap select-text">{log.message}</span>
              </div>
            ))}
            {consoleLogs.length === 0 && (
              <div className="text-slate-500 italic text-center py-4">No logged outputs yet. Run requests to see debugging info.</div>
            )}
          </div>
        </footer>

      </main>

    </div>
  );
}
