/**
 * Loader Controller
 * Utility functions for managing loaders (loading indicators)
 */

/**
 * Show loader
 * @param {string} text - Optional loading text
 */
const showLoader = (text = 'Loading...') => {
  // This is primarily a client-side function
  // The actual display logic is in the Loaders.ejs component
  return {
    show: true,
    text: text
  };
};

/**
 * Hide loader
 */
const hideLoader = () => {
  // This is primarily a client-side function
  // The actual display logic is in the Loaders.ejs component
  return {
    show: false
  };
};

/**
 * Show table skeleton metadata
 * @param {number} rows
 * @param {number} columns
 */
const showTableSkeleton = (rows = 5, columns = 4) => {
  return {
    type: 'table',
    show: true,
    rows,
    columns
  };
};

/**
 * Hide table skeleton metadata
 */
const hideTableSkeleton = () => {
  return {
    type: 'table',
    show: false
  };
};

module.exports = {
  showLoader,
  hideLoader,
  showTableSkeleton,
  hideTableSkeleton
};

