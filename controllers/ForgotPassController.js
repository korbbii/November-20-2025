const { User } = require('../models');
const bcrypt = require('bcrypt');

/**
 * Verify user identity for password recovery
 * Can verify by name or username
 */
const verifyUser = async (req, res) => {
  try {
    const { type, value } = req.body;

    // Validate input
    if (!type || !value) {
      return res.status(400).json({
        success: false,
        message: 'Verification type and value are required'
      });
    }

    if (type !== 'name' && type !== 'username') {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification type. Use "name" or "username"'
      });
    }

    // Find user by name or username
    const whereClause = type === 'name' 
      ? { name: value.trim() }
      : { username: value.trim() };

    const user = await User.findOne({
      where: whereClause
    });

    // Check if user exists
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found. Please check your information and try again.'
      });
    }

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact an administrator.'
      });
    }

    // Return success (user verified)
    // Note: We don't return the password as it's hashed
    // The frontend will show a message or allow password reset
    res.json({
      success: true,
      message: 'User verified successfully',
      user: {
        id: user.id,
        name: user.name,
        username: user.username
      }
    });
  } catch (error) {
    console.error('Verify user error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during verification. Please try again.'
    });
  }
};

/**
 * Reset password for verified user
 */
const resetPassword = async (req, res) => {
  try {
    const { userId, newPassword } = req.body;

    // Validate input
    if (!userId || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'User ID and new password are required'
      });
    }

    // Validate password strength
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Find user
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user password
    await user.update({
      password: hashedPassword
    });

    res.json({
      success: true,
      message: 'Password reset successfully. You can now login with your new password.'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during password reset. Please try again.'
    });
  }
};

/**
 * Get user password hint (for display purposes)
 * Note: This is a simplified approach - in production, you might want to
 * implement a more secure password recovery system with email verification
 */
const getPasswordHint = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Since passwords are hashed, we can't retrieve the original
    // Return a message indicating password reset is needed
    res.json({
      success: true,
      message: 'Password cannot be retrieved as it is securely hashed. Please reset your password.',
      requiresReset: true
    });
  } catch (error) {
    console.error('Get password hint error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred. Please try again.'
    });
  }
};

module.exports = {
  verifyUser,
  resetPassword,
  getPasswordHint
};
