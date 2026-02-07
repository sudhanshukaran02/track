// ⭐ MUST BE FIRST — Loads environment variables BEFORE anything else
import 'dotenv/config';

import express from 'express';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';

// Route imports
import authRoutes from './routes/authRoutes.js';
import asteroidRoutes from './routes/asteroidRoutes.js';
import watchlistRoutes from './routes/watchlistRoutes.js';
import alertRoutes from './routes/alertRoutes.js';

// Service imports
import { initializeNASADataFeed } from './services/nasaService.js';
import { initializeAlertScheduler } from './services/alertService.js';
import { setupSocketHandlers } from './sockets/socketHandlers.js';


// ⭐ FAIL FAST (Senior Developer Practice)
if (!process.env.NASA_API_KEY) {
  throw new Error("❌ NASA_API_KEY is missing in the .env file");
}

if (!process.env.MONGO_URI && !process.env.MONGODB_URI) {
  throw new Error("❌ MongoDB connection string missing in .env");
}

const app = express();
const server = http.createServer(app);

// ⭐ Socket Setup
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});


// ✅ Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));


// ✅ MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI || process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });


// ✅ Routes
app.use('/api/auth', authRoutes);
app.use('/api/asteroids', asteroidRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/alerts', alertRoutes);


// ✅ Health Check (Recruiters LOVE this endpoint)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date()
  });
});


// ✅ Global Error Handler
app.use((err, req, res, next) => {
  console.error("🔥 Server Error:", err.stack);

  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});


// ✅ Socket Handlers
setupSocketHandlers(io);


// ✅ Initialize Background Services
initializeNASADataFeed();
initializeAlertScheduler(io);


// ✅ Start Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Cosmic Watch Backend running on port ${PORT}`);
});


// Export (good for testing later)
export { app, io };
