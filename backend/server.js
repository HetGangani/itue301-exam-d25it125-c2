const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const connectDB = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

// Basic Phase 1 health endpoint; API routes and middleware are added in Phase 2 (Task 3)
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'SwiftParcel backend is running' });
});

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`[SERVER] Listening on port ${PORT}`);
    });
  } catch (error) {
    console.error(`[SERVER] Startup aborted: ${error.message}`);
    process.exit(1);
  }
};

startServer();
