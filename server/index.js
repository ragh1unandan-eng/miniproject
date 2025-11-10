const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const redis = require('redis');
require('dotenv').config();

const connectDB = require('./config/database');
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const projectRoutes = require('./routes/projects');
const teamRoutes = require('./routes/teams');
const aiRoutes = require('./routes/ai');
const gamificationRoutes = require('./routes/gamification');
const notificationRoutes = require('./routes/notifications');

const app = express();
const server = http.createServer(app);

// Parse CORS origins (comma-separated)
const corsOrigins = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ["http://localhost:3000"];

const io = socketIo(server, {
  cors: {
    origin: corsOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (corsOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Socket.IO for real-time updates
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-project', (projectId) => {
    socket.join(`project-${projectId}`);
  });

  socket.on('join-team', (teamId) => {
    socket.join(`team-${teamId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/notifications', notificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root index - provide a small API description so visiting / in a browser is helpful
app.get('/', (req, res) => {
  res.json({
    service: 'Task Manager Backend',
    message: 'This is the API server. All API routes are under /api/',
    endpoints: [
      '/api/health',
      '/api/auth',
      '/api/tasks',
      '/api/projects',
      '/api/teams',
      '/api/ai',
      '/api/notifications'
    ]
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Connect to database with retry logic
const connectDBWithRetry = async (retries = 5, delay = 5000) => {
  for (let i = 0; i < retries; i++) {
    try {
      await connectDB();
      return;
    } catch (error) {
      console.error(`Database connection attempt ${i + 1} failed:`, error.message);
      if (i < retries - 1) {
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error('Failed to connect to database after all retries');
        process.exit(1);
      }
    }
  }
};

// Connect to Redis with retry logic
const connectRedisWithRetry = async (retries = 5, delay = 5000) => {
  const redisClient = redis.createClient({ url: process.env.REDIS_URL });
  redisClient.on('error', (err) => console.error('Redis Client Error', err));
  
  for (let i = 0; i < retries; i++) {
    try {
      await redisClient.connect();
      console.log('Redis connected successfully');
      return redisClient;
    } catch (error) {
      console.error(`Redis connection attempt ${i + 1} failed:`, error.message);
      if (i < retries - 1) {
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error('Failed to connect to Redis after all retries');
        // Don't exit, Redis is optional for some features
        return null;
      }
    }
  }
};

// Initialize connections and start server
let redisClient = null;
(async () => {
  try {
    await connectDBWithRetry();
    redisClient = await connectRedisWithRetry();
    
    // Make io available to routes
    app.set('io', io);
    if (redisClient) {
      app.set('redis', redisClient);
    }
    
    // Start server only after connections are established
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to initialize server:', error);
    process.exit(1);
  }
})();

module.exports = { app, io, redisClient };

