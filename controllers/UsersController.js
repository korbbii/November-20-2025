const { User } = require('../models');
const bcrypt = require('bcrypt');
const { recordLogFromRequest } = require('../utils/activityLogger');
const { sendWelcomeEmail } = require('./MailController');

/**
 * Get all users
 */
const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: ['id', 'name', 'username', 'role', 'status', 'createdAt', 'updatedAt'],
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
};

/**
 * Get single user by ID
 */
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: ['id', 'name', 'username', 'role', 'status', 'createdAt', 'updatedAt']
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
};

/**
 * Create a new user
 */
const createUser = async (req, res) => {
  try {
    const { name, username, email, password, role } = req.body;

    // Validate input
    if (!name || !username || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, username, password, and role are required'
      });
    }

    // Check if username already exists
    const existingUser = await User.findOne({
      where: { username: username.trim() }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Username already exists'
      });
    }

    // Validate role
    const validRoles = ['admin', 'staff', 'user'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be admin, staff, or user'
      });
    }

    // Store original password before hashing (for email)
    const originalPassword = password;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      name: name.trim(),
      username: username.trim(),
      email: email ? email.trim() : null,
      password: hashedPassword,
      role: role,
      status: 'active'
    });

    // Send welcome email with credentials (non-blocking)
    if (email && email.trim()) {
      sendWelcomeEmail({
        name: user.name,
        email: email.trim(),
        username: user.username,
        password: originalPassword
      }).catch(err => {
        // Log error but don't fail user creation
        console.error('Failed to send welcome email:', err);
      });
    }

    recordLogFromRequest(req, {
      title: 'User Created',
      description: `Added user "${user.name}" (${user.username}) with role ${user.role}`,
      metadata: {
        action: 'create_user',
        targetUserId: user.id
      }
    });

    res.json({
      success: true,
      message: 'User created successfully',
      data: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user'
    });
  }
};

/**
 * Update user
 */
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, username, password, role } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if username is being changed and if it already exists
    if (username && username.trim() !== user.username) {
      const existingUser = await User.findOne({
        where: { username: username.trim() }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Username already exists'
        });
      }
    }

    // Update fields
    if (name) user.name = name.trim();
    if (username) user.username = username.trim();
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      user.password = hashedPassword;
    }
    if (role) {
      const validRoles = ['admin', 'staff', 'user'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role. Must be admin, staff, or user'
        });
      }
      user.role = role;
    }

    await user.save();

    recordLogFromRequest(req, {
      title: 'User Updated',
      description: `Updated user "${user.name}" (${user.username})`,
      metadata: {
        action: 'update_user',
        targetUserId: user.id,
        updatedRole: user.role
      }
    });

    res.json({
      success: true,
      message: 'User updated successfully',
      data: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    });
  }
};

/**
 * Update user status
 */
const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate status
    if (!status || !['active', 'restrict'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be active or restrict'
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.status = status;
    await user.save();

    recordLogFromRequest(req, {
      title: 'User Status Updated',
      description: `Changed ${user.name}'s status to ${status}`,
      metadata: {
        action: 'update_user_status',
        targetUserId: user.id,
        status
      }
    });

    res.json({
      success: true,
      message: 'User status updated successfully',
      data: {
        id: user.id,
        status: user.status
      }
    });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
};

/**
 * Delete user
 */
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent deleting the current logged-in user
    if (req.session && req.session.userId && parseInt(id) === req.session.userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    await user.destroy();

    recordLogFromRequest(req, {
      title: 'User Deleted',
      description: `Deleted user "${user.name}" (${user.username})`,
      metadata: {
        action: 'delete_user',
        targetUserId: user.id
      }
    });

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
  deleteUser
};

