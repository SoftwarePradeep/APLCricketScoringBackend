const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const nodeCrypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 5000;

if (!globalThis.crypto) {
  globalThis.crypto = {
    getRandomValues: (buffer) => {
      return nodeCrypto.randomFillSync(buffer);
    },
    subtle: nodeCrypto.webcrypto ? nodeCrypto.webcrypto.subtle : undefined,
  };
}
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/APLScoring';

app.use(cors());
app.use(express.json());

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch((err) => console.error('MongoDB connection error:', err.message));

// Basic route
app.get('/', (req, res) => {
  res.send('Cricket Scoring Backend API');
});

const userRouter = require('./routes/user');
const teamRouter = require('./routes/teams');

// Register user routes
app.use('/', userRouter);
// Register team routes
app.use('/', teamRouter);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
