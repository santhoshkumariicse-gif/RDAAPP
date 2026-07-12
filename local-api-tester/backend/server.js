const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend and other origins
app.use(cors());

// Parse JSON and URL-encoded bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Custom request logger
app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));

// Proxy request handler
app.post('/proxy', async (req, res) => {
  const { method, url, headers = {}, body } = req.body;

  if (!url) {
    return res.status(400).json({
      success: false,
      error: 'Target URL is required for proxying requests.'
    });
  }

  console.log(`\n[PROXY REQUEST] Forwarding ${method} -> ${url}`);
  console.log('Headers:', JSON.stringify(headers, null, 2));
  if (body) {
    console.log('Body:', JSON.stringify(body, null, 2));
  }

  const startTime = Date.now();

  try {
    const config = {
      method: method || 'GET',
      url,
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'Content-Type': 'application/json',
        ...headers
      },
      data: body,
      timeout: 10000, // 10 seconds timeout
      validateStatus: () => true // Allow receiving any status code without throwing
    };

    const response = await axios(config);
    const duration = Date.now() - startTime;

    console.log(`[PROXY RESPONSE] Done in ${duration}ms with status ${response.status}`);

    return res.json({
      success: true,
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
      data: response.data,
      duration
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[PROXY ERROR] Request failed after ${duration}ms:`, error.message);

    return res.status(500).json({
      success: false,
      error: error.message,
      details: error.response?.data || null,
      status: error.response?.status || 500,
      duration
    });
  }
});

// Mock Endpoints
app.get('/mock/users', (req, res) => {
  res.json({
    success: true,
    timestamp: new Date(),
    count: 3,
    users: [
      { id: '1', name: 'John Doe', email: 'john@example.com', role: 'driver', isActive: true },
      { id: '2', name: 'Jane Smith', email: 'jane@example.com', role: 'owner', isActive: true },
      { id: '3', name: 'Bob Johnson', email: 'bob@example.com', role: 'admin', isActive: false }
    ]
  });
});

app.get('/mock/orders', (req, res) => {
  res.json({
    success: true,
    timestamp: new Date(),
    count: 2,
    orders: [
      { id: 'ORD-101', customer: 'Lorry Transport Co 1', amount: 15000, status: 'completed', date: '2026-07-05' },
      { id: 'ORD-102', customer: 'Lorry Transport Co 2', amount: 22000, status: 'pending', date: '2026-07-07' }
    ]
  });
});

// Default Health check route
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'local-api-tester-proxy',
    port: PORT,
    timestamp: new Date()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'An internal server error occurred'
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 API Tester Proxy Server running on http://localhost:${PORT}`);
  console.log(`Mock routes available:`);
  console.log(` - GET http://localhost:${PORT}/mock/users`);
  console.log(` - GET http://localhost:${PORT}/mock/orders`);
  console.log(`Proxy route available:`);
  console.log(` - POST http://localhost:${PORT}/proxy`);
});
