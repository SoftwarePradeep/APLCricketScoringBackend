const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Basic route
app.get('/', (req, res) => {
  res.send('Cricket Scoring Backend API');
});

const userRouter = require('./routes/user');
// Register user routes
app.use('/', userRouter);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
