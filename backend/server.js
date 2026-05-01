// ============================================================
// Smart Health Tracker - Main Server
// ============================================================
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); 
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const healthRoutes = require('./routes/health');
const aiRoutes = require('./routes/ai');
const reportRoutes = require('./routes/reports');

const { errorHandler } = require('./middleware/errorHandler');

const app = express();

// ── Security & CORS Middleware ───────────────────────────────
app.use(helmet());

// Updated CORS to allow both your local testing and your live Netlify site
app.use(cors({
  origin: [
    'http://localhost:5173', 
    'https://goatedhealthtracker.netlify.app'
  ],
  credentials: true
}));

// ── Rate Limiting ────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});

app.use('/api/', limiter);

// ── Body Parser ──────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ── Logger ───────────────────────────────────────────────────
app.use(morgan('dev'));

// ── Root Route (FIXES THE "ROUTE NOT FOUND" ERROR) ───────────
app.get('/', (req, res) => {
  res.json({ 
    status: 'success', 
    message: 'Smart Health Tracker API is Live and Connected!',
    documentation: '/api/health-check'
  });
});

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/reports', reportRoutes);

// ── Health Check ─────────────────────────────────────────────
app.get('/api/health-check', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ── 404 Handler ──────────────────────────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error Handler ────────────────────────────────────────────
app.use(errorHandler);

// ── Database Connection ──────────────────────────────────────
const connectDB = async () => {
  try {
    // Priority given to MONGODB_URI from Render Environment Variables
    const connString = process.env.MONGODB_URI;
    await mongoose.connect(connString);
    console.log('✅ MongoDB Connected Successfully');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    // Don't exit immediately on Render, let it try to reconnect
  }
};

// ── Start Server ─────────────────────────────────────────────
// Render uses process.env.PORT automatically
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server is running on port ${PORT}`);
  });
});

module.exports = app;