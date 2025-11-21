const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const logger = require('./utils/logger');

dotenv.config();

if (process.env.DATABASE_URL?.includes('localhost')) {
  const patched = process.env.DATABASE_URL.replace('localhost', '127.0.0.1');
  logger.info('Patched DATABASE_URL host from localhost to 127.0.0.1 to avoid IPv6 resolution issues.');
  process.env.DATABASE_URL = patched;
}

const app = express();
const allowedOrigins = Array.from(new Set(
  [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:3000',
  ]
    .filter(Boolean)
    .map((origin) => origin.replace(/\/$/, ''))
));
const isAllowedOrigin = (origin = '') =>
  allowedOrigins.includes(origin.replace(/\/$/, ''));
const corsOptions = {
  credentials: true,
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
};

// Core middleware
app.use(cors(corsOptions));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedOrigin(origin)) {
    res.header('Access-Control-Allow-Origin', origin.replace(/\/$/, ''));
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  res.header(
    'Access-Control-Allow-Headers',
    req.headers['access-control-request-headers'] || 'Origin, X-Requested-With, Content-Type, Accept, Authorization'
  );
  res.header(
    'Access-Control-Allow-Methods',
    req.headers['access-control-request-method'] || 'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS'
  );
  res.header('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Routes
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const universityRoutes = require('./routes/university');
const industryRoutes = require('./routes/industry');
const meetingRoutes = require('./routes/meeting');
const issueRoutes = require('./routes/issue');
const reportRoutes = require('./routes/report');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');
const staffRoutes = require('./routes/staff');
const documentsRoutes = require('./routes/documents');
const companiesRoutes = require('./routes/companies');
const activitiesRoutes = require('./routes/activities');
const problemsRoutes = require('./routes/problems');
const facilitiesRoutes = require('./routes/facilities');
const faviconPath = path.join(__dirname, 'public', 'favicon.ico');
app.get('/favicon.ico', (req, res) => {
  if (fs.existsSync(faviconPath)) {
    res.sendFile(faviconPath);
  } else {
    res.status(204).end();
  }
});

app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/universities', universityRoutes);
app.use('/api/industries', industryRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/problems', problemsRoutes);
app.use('/api/facilities', facilitiesRoutes);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  logger.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

module.exports = app;
