const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const connectDB = require('./config/db');
const { registerNotificationListeners } = require('./events/notificationListener');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// 1. CORS headers for the Vite frontend
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  return next();
});

// 2. Global request logger (captures final status on response finish)
app.use(requestLogger);

// 3. JSON body parser
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'SwiftParcel backend is running' });
});

// 4. Mount REST API routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

// 5. 404 handler for unknown routes
app.use(notFoundHandler);

// 6. Global error handler (must be registered last)
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    registerNotificationListeners();
    app.listen(PORT, () => {
      console.log(`[SERVER] Listening on port ${PORT}`);
    });
  } catch (error) {
    console.error(`[SERVER] Startup aborted: ${error.message}`);
    process.exit(1);
  }
};

startServer();
