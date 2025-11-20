/**
 * Middleware to check if user is authenticated and has staff role
 * This middleware ensures only staff users can access staff routes
 */
const { User } = require('../../models');

const staffMiddleware = async (req, res, next) => {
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

    // Check if user has staff role
    if (user.role !== 'staff') {
      return res.status(403).send('Access denied. Staff access only.');
    }

    // Attach user to request for use in controllers
    req.user = user;
    
    next();
  } catch (error) {
    console.error('Staff middleware error:', error);
    return res.status(500).send('Internal server error');
  }
};

module.exports = staffMiddleware;

