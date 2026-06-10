const express = require('express');
const router = express.Router();
const User = require('../models/User');

// POST /user-signup
router.post('/user-signup', async (req, res) => {
  try {
    const { name, age, mobile, email, password } = req.body;
    if (!name || !age || !password) {
      return res.status(400).json({ message: 'Name, age, and password are required.' });
    }
    // Password validation
    if (password.length < 8 || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters and contain at least one special character.' });
    }
    // Age-based mobile validation
    if (age >= 20 && !mobile) {
      return res.status(400).json({ message: 'Mobile number is required for users age 20 or above.' });
    }
    const user = new User({ name, age, mobile, email, password });
    await user.save();
    res.status(201).json({ message: 'User registered successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /login
router.post('/login', (req, res) => {
  // Dummy response for testing without database
  res.json({ message: 'hi pradeep' });
});

module.exports = router;
