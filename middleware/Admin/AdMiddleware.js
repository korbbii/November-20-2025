/**
 * Middleware to check if user is authenticated and has admin role
 * This middleware ensures only admin users can access admin routes
 */
const { User } = require('../../models');

const adminMiddleware = async (req, res, next) => {
  try {
    // Check if sessions are configured
    if (!req.session) {
      console.warn('Warning: express-session is not configured. Please install and configure express-session.');
      return res.status(401).send('Authentication required. Please configure express-session.');
    }

    // Check if user session exists
    if (!req.session.userId) {
      return res.redirect('/');
    }

    // Get user from database
    const user = await User.findByPk(req.session.userId);

    // Check if user exists and is active
    if (!user || user.status !== 'active') {
      if (req.session.destroy) {
        req.session.destroy();
      }
      return res.redirect('/');
    }

    // Check if user has admin role
    if (user.role !== 'admin') {
      return res.status(403).send('Access denied. Admin access only.');
    }

    // Attach user to request for use in controllers
    req.user = user;
    
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    return res.status(500).send('Internal server error');
  }
};

module.exports = adminMiddleware;

