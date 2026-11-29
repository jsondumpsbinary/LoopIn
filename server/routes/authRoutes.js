const express = require('express');
const { users } = require('../data/demoData');

const router = express.Router();

// POST /api/login
// Validates email and password against the configured demo student accounts.
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please enter both email and password.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const matchedUser = users.find(
    (user) => user.email.toLowerCase() === normalizedEmail && user.password === password
  );

  if (!matchedUser) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password. Try student@loopin.com / loopin123.',
    });
  }

  // Never send the password back to the mobile client.
  return res.status(200).json({
    success: true,
    message: 'Login successful.',
    user: {
      id: matchedUser.id,
      name: matchedUser.name,
      email: matchedUser.email,
      course: matchedUser.course,
      avatarInitials: matchedUser.avatarInitials,
      avatarColor: matchedUser.avatarColor,
    },
  });
});

module.exports = router;
