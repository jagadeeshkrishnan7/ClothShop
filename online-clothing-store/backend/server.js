require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();

// CORS — allow origins from env var (comma-separated) or all in development
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : [];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, server-to-server)
    if (!origin) return callback(null, true);
    // In production restrict to configured origins; in dev allow all
    if (process.env.NODE_ENV === 'production' && allowedOrigins.length > 0) {
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS: origin ${origin} not allowed`));
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());
// Serve uploaded payment screenshots
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Serve public images (products/categories/ads)
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));

// Routes
const productsRoute = require('./routes/products');
const categoriesRoute = require('./routes/categories');
const ordersRoute = require('./routes/orders');
const adminRoute = require('./routes/admin');

app.use('/api/products', productsRoute);
app.use('/api/categories', categoriesRoute);
app.use('/api/orders', ordersRoute);
app.use('/api/admin', adminRoute);

// Browser-friendly test/health page — hit <backendUrl>/test in browser
app.get('/test', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <title>Server Status</title>
      <style>
        body { font-family: Arial, sans-serif; background: #f0f4f8; display: flex;
               align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
        .card { background: #fff; border-radius: 12px; padding: 48px 56px;
                box-shadow: 0 4px 24px rgba(0,0,0,.1); text-align: center; }
        h1 { color: #22c55e; margin: 0 0 8px; font-size: 2rem; }
        p  { color: #555; margin: 4px 0; }
        .badge { display:inline-block; background:#dcfce7; color:#166534;
                 border-radius:99px; padding:4px 16px; font-weight:700;
                 font-size:.85rem; margin-top:16px; }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>&#x2705; Server is Running</h1>
        <p><strong>Online Clothing Store — Backend API</strong></p>
        <p>Time: ${new Date().toISOString()}</p>
        <p>Environment: ${process.env.NODE_ENV || 'development'}</p>
        <p>Port: ${process.env.PORT || 5000}</p>
        <div class="badge">API base: /api</div>
      </div>
    </body>
    </html>
  `);
});

// JSON health-check for automated monitors
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development'
  });
});

// Get theme
app.get('/api/theme', (req, res) => {
  try {
    const themeData = fs.readFileSync(path.join(__dirname, 'data/theme.json'), 'utf8');
    res.json(JSON.parse(themeData));
  } catch (error) {
    console.error('Error reading theme:', error);
    res.status(500).json({ error: 'Failed to read theme' });
  }
});

// Get ads
app.get('/api/ads', (req, res) => {
  try {
    const adsData = fs.readFileSync(path.join(__dirname, 'data/ads.json'), 'utf8');
    res.json(JSON.parse(adsData));
  } catch (error) {
    console.error('Error reading ads:', error);
    res.status(500).json({ error: 'Failed to read ads' });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  Online Clothing Store — Backend`);
  console.log(`  ➜  Server  : http://0.0.0.0:${PORT}`);
  console.log(`  ➜  Test    : http://localhost:${PORT}/test`);
  console.log(`  ➜  Health  : http://localhost:${PORT}/api/health`);
  console.log(`  ➜  Env     : ${process.env.NODE_ENV || 'development'}\n`);
});
