/**
 * Side Modal Controller
 * Utility functions for managing side modals (toast notifications)
 */

/**
 * Show success side modal
 * @param {string} message - Optional custom message
 */
const showSuccess = (message = 'Success') => {
  // This is primarily a client-side function
  // The actual display logic is in the Sidemodals.ejs component
  return {
    type: 'success',
    message: message
  };
};

/**
 * Show error side modal
 * @param {string} message - Optional custom message
 */
const showError = (message = 'Fail') => {
  // This is primarily a client-side function
  // The actual display logic is in the Sidemodals.ejs component
  return {
    type: 'error',
    message: message
  };
};

/**
 * Show logout success side modal
 * @param {string} message - Optional custom message
 */
const showLogoutSuccess = (message = 'Logout Successfully') => {
  // This is primarily a client-side function
  // The actual display logic is in the Sidemodals.ejs component
  return {
    type: 'logout-success',
    message: message
  };
};

module.exports = {
  showSuccess,
  showError,
  showLogoutSuccess
};

