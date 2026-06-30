require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const db = require('./db');
const authMiddleware = require('./middleware/auth');

const app = express();
const DEFAULT_PORT = 5000;
const FALLBACK_PORT = 5001;
const PORT = Number(process.env.PORT) || DEFAULT_PORT;
const HOST = process.env.HOST || '127.0.0.1';

// Middlewares configuration and loading below

// Global Middlewares
app.use(cors());
app.use(express.json());

// Configure Rate Limiter for AI endpoints
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests',
    details: 'You have reached the API limit. Please try again in 15 minutes.'
  }
});

// Load route handlers
const authRouter = require('./routes/auth');
const analyzeRouter = require('./routes/analyze');
const chatRouter = require('./routes/chat');
const historyRouter = require('./routes/history');
const reportRouter = require('./routes/report');

// Mount routes
app.use('/api/auth', authRouter);
app.use('/api/analyze', authMiddleware, aiLimiter, analyzeRouter);
app.use('/api/chat', authMiddleware, aiLimiter, chatRouter);
app.use('/api/history', authMiddleware, historyRouter);
app.use('/api/report', authMiddleware, reportRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    database: db.getIsFallback() ? 'fallback-file' : 'mongodb',
    timestamp: new Date()
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    details: err.message
  });
});

// Connect to database and start server
async function startServer() {
  await db.connectDB();

  const listen = (port, host) => {
    const server = app.listen(port, host, () => {
      console.log(`SymptomSense Server is running on http://${host}:${port}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        const nextPort = port === PORT ? FALLBACK_PORT : port + 1;
        if (nextPort !== port) {
          console.warn(`Port ${port} is busy. Retrying on port ${nextPort}...`);
          server.close(() => listen(nextPort, host));
        } else {
          console.error('Server error:', error);
          process.exit(1);
        }
      } else {
        console.error('Server error:', error);
        process.exit(1);
      }
    });
  };

  listen(PORT, HOST);
}
startServer();
