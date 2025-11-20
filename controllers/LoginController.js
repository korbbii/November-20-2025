const { User } = require('../models');
const bcrypt = require('bcrypt');
const { recordLog } = require('../utils/activityLogger');

/**
 * Handle user login
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Find user by username
    const user = await User.findOne({
      where: { username: username.trim() }
    });

    // Check if user exists
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    // Check if user is restricted
    if (user.status === 'restrict') {
      return res.status(403).json({
        success: false,
        restricted: true,
        message: 'Your account has been restricted. Please contact your administrator.'
      });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact an administrator.'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password'
      });
    }

    // Create session
    req.session.userId = user.id;
    req.session.userRole = user.role;
    req.session.userName = user.name;
    req.session.username = user.username;

    recordLog({
      title: 'User Login',
      description: `${user.name} logged into the system`,
      userName: user.name,
      userRole: user.role,
      metadata: {
        username: user.username,
        action: 'login',
        ip: req.ip
      }
    });

    // Return success with role-based redirect
    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role
      },
      redirect: user.role === 'admin' ? '/admin/dashboard' : '/staff/dashboard'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during login. Please try again.'
    });
  }
};

module.exports = {
  login
};

