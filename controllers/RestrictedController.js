/**
 * Restricted User Controller
 * Handles restricted user access and related operations
 */

/**
 * Check if user is restricted
 * @param {Object} user - User object from database
 * @returns {boolean} - True if user is restricted
 */
const isUserRestricted = (user) => {
  return user && user.status === 'restrict';
};

/**
 * Get restricted user message
 * @returns {string} - Restricted user message
 */
const getRestrictedMessage = () => {
  return 'Your account has been restricted. Please contact your administrator.';
};

module.exports = {
  isUserRestricted,
  getRestrictedMessage
};

