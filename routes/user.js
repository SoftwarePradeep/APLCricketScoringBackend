const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'apl-secret-key';

function isValidPassword(password) {
  return password.length >= 8
    && /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /\d/.test(password)
    && /[!@#$%^&*(),.?":{}|<>]/.test(password);
}

// calculate age from dob string (YYYY-MM-DD or ISO string)
function calculateAge(dobStr) {
  const birth = new Date(dobStr);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  if (birth > today) return null;
  let years = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) years--;
  return years;
}

function formatUserResponse(user) {
  return {
    id: user._id,
    mobile: user.mobile,
    email: user.email,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    logo: user.logo || null,
    age: user.age,
    dob: user.dob ? user.dob.toISOString().split('T')[0] : null,
    playerRole: user.playerRole || 'None',
    battingStyle: user.battingStyle || 'None',
    bowlingStyle: user.bowlingStyle || 'None',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function findUserByIdentifier({ id, token, username }) {
  let user = null;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload && payload.id) {
        user = await User.findById(payload.id);
      }
    } catch (err) {
      // invalid token, fall back to id/username
    }
  }
  if (!user && id) {
    try {
      user = await User.findById(id);
    } catch (err) {
      // invalid id format, ignore
    }
  }
  if (!user && username) {
    user = await User.findOne({ username: username.toLowerCase() });
  }
  return user;
}

// POST /user-signup
router.post('/user-signup', async (req, res) => {
  try {
    const { mobile, email, username, firstName, lastName, logo, dob, password, confirmPassword, playerRole, battingStyle, bowlingStyle } = req.body;

    if (!mobile || !email || !username || !firstName || !lastName || !dob || !password || !confirmPassword) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const parsedAge = calculateAge(dob);
    if (parsedAge === null || !Number.isInteger(parsedAge) || parsedAge < 0) {
      return res.status(400).json({ message: 'Date of birth (dob) is invalid or in the future.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Confirm password does not match password.' });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and include 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.'
      });
    }

    const existingUser = await User.findOne({ username: username.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'Username already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      mobile,
      email,
      username: username.toLowerCase(),
      firstName,
      lastName,
      logo: logo || null,
      dob: new Date(dob),
      age: parsedAge,
      password: hashedPassword,
      playerRole: playerRole || 'None',
      battingStyle: battingStyle || 'None',
      bowlingStyle: bowlingStyle || 'None',
    });

    await user.save();
    const token = jwt.sign(
      { id: user._id, username: user.username },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: formatUserResponse(user)
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const token = jwt.sign(
      { id: user._id, username: user.username },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: formatUserResponse(user)
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /update-user
router.put('/update-user', async (req, res) => {
  try {
    const { id, token, username, mobile, firstName, lastName, email, dob, logo, playerRole, battingStyle, bowlingStyle } = req.body;

    if (!id && !token && !username) {
      return res.status(400).json({ message: 'id, token or username is required to identify the user.' });
    }

    const user = await findUserByIdentifier({ id, token, username });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // update allowed fields if provided
    if (mobile) user.mobile = mobile;
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (email) user.email = email;
    if (logo !== undefined) user.logo = logo || null;
    if (playerRole) user.playerRole = playerRole;
    if (battingStyle) user.battingStyle = battingStyle;
    if (bowlingStyle) user.bowlingStyle = bowlingStyle;

    if (dob) {
      const newAge = calculateAge(dob);
      if (newAge === null || !Number.isInteger(newAge) || newAge < 0) {
        return res.status(400).json({ message: 'Date of birth (dob) is invalid or in the future.' });
      }
      user.dob = new Date(dob);
      user.age = newAge;
    }

    await user.save();

    res.json({
      message: 'User updated successfully',
      user: formatUserResponse(user)
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /getAllUsers
router.get('/getAllUsers', async (req, res) => {
  try {
    const users = await User.find();
    const result = users.map(user => formatUserResponse(user));
    res.json({ message: 'Users retrieved successfully', users: result });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
