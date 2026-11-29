// authRoutes.js
// Handles login requests.
// POST /api/login — checks the email and password against the demo user.

const express = require('express');
const router = express.Router();
const { demoUser } = require('../data/demoData');

// POST /api/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  // Basic validation — make sure both fields are provided
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
  }

  // Check if the credentials match our demo user
  if (email === demoUser.email && password === demoUser.password) {
    // Login successful — return user info (never return the password!)
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: {
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
      },
    });
  }

  // Credentials don't match
  return res.status(401).json({
    success: false,
    message: 'Invalid email or password. Please try again.',
  });
});

module.exports = router;
