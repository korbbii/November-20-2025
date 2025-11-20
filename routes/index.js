const express = require('express');
const router = express.Router();
const reportController = require('../controllers/ReportController');
const billingController = require('../controllers/BillingController');
const logsController = require('../controllers/LogsController');
const authController = require('../controllers/AuthController');
const loginController = require('../controllers/LoginController');
const forgotPassController = require('../controllers/ForgotPassController');
const servicesController = require('../controllers/ServicesController');
const itemsController = require('../controllers/ItemsController');
const printController = require('../controllers/PrintController');
const archiveController = require('../controllers/ArchiveController');
const staffMiddleware = require('../middleware/Staff/StaffMiddleware');
const adminMiddleware = require('../middleware/Admin/AdMiddleware');
const { recordLog } = require('../utils/activityLogger');

// Authentication routes
router.post('/api/login', loginController.login);
router.post('/api/logout', authController.logout);
router.get('/api/auth/check', authController.checkAuth);

// Forgot password routes
router.post('/api/forgot-password/verify', forgotPassController.verifyUser);
router.post('/api/forgot-password/reset', forgotPassController.resetPassword);
router.get('/logout', async (req, res) => {
  const actor = {
    name: req?.session?.userName,
    role: req?.session?.userRole,
    username: req?.session?.username
  };

  // Record log before destroying session to ensure we have user data
  if (actor.name) {
    try {
      await recordLog({
        title: 'User Logout',
        description: `${actor.name} logged out of the system`,
        userName: actor.name,
        userRole: actor.role,
        metadata: {
          username: actor.username,
          action: 'logout'
        }
      });
    } catch (error) {
      console.error('Failed to record logout log:', error);
    }
  }

  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.clearCookie('connect.sid');
    res.redirect('/?logout=success');
  });
});

// API health check
router.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString()
  });
});

// Example route
router.get('/api/test', (req, res) => {
  res.json({
    message: 'API is working!'
  });
});

// Admin routes - All admin routes are protected by adminMiddleware
router.get('/admin/dashboard', adminMiddleware, (req, res) => {
  res.render('Admin/Admin-dashboard', {
    pageTitle: 'MotoParts Admin Dashboard',
    user: req.user,
    showSkeletons: req.query.login === 'success'
  });
});

// Admin users page
router.get('/admin/users', adminMiddleware, (req, res) => {
  res.render('Admin/Users', {
    pageTitle: 'MotoParts Users Management',
    user: req.user
  });
});

// Users API routes
const usersController = require('../controllers/UsersController');
router.get('/api/users', adminMiddleware, usersController.getAllUsers);
router.get('/api/users/:id', adminMiddleware, usersController.getUserById);
router.post('/api/users', adminMiddleware, usersController.createUser);
router.put('/api/users/:id', adminMiddleware, usersController.updateUser);
router.patch('/api/users/:id/status', adminMiddleware, usersController.updateUserStatus);
router.delete('/api/users/:id', adminMiddleware, usersController.deleteUser);

// Admin items page
router.get('/admin/items', adminMiddleware, (req, res) => {
  res.render('Admin/Items', {
    pageTitle: 'MotoParts Items Management',
    user: req.user
  });
});

// Legacy parts route -> redirect to items
router.get('/admin/parts', adminMiddleware, (req, res) => {
  res.redirect(301, '/admin/items');
});

// Items API routes
router.get('/api/items/dashboard', adminMiddleware, itemsController.getDashboardStats);
router.get('/api/items', adminMiddleware, itemsController.getItems);
router.get('/api/items/:id', adminMiddleware, itemsController.getItemById);
router.post('/api/items', adminMiddleware, itemsController.createItem);
router.put('/api/items/:id', adminMiddleware, itemsController.updateItem);
router.post('/api/items/:id/restock', adminMiddleware, itemsController.restockItem);
router.delete('/api/items/:id', adminMiddleware, itemsController.deleteItem);

// Admin motorcycles page
router.get('/admin/motorcycles', adminMiddleware, (req, res) => {
  res.render('Admin/Motorcycles', {
    pageTitle: 'MotoParts Motorcycles Management',
    user: req.user
  });
});

// Motorcycles API routes
const motorController = require('../controllers/MotorController');
const applicationController = require('../controllers/ApplicationController');
router.get('/api/motorcycles/dashboard', adminMiddleware, motorController.getDashboardStats);
router.get('/api/motorcycles', adminMiddleware, motorController.getAllMotorcycles);
router.get('/api/motorcycles/:id', adminMiddleware, motorController.getMotorcycleById);
router.post('/api/motorcycles', adminMiddleware, motorController.uploadMiddleware, motorController.createMotorcycle);
router.put('/api/motorcycles/:id', adminMiddleware, motorController.uploadMiddleware, motorController.updateMotorcycle);
router.delete('/api/motorcycles/:id', adminMiddleware, motorController.deleteMotorcycle);
router.get('/api/staff/motorcycles', staffMiddleware, motorController.getAllMotorcycles);
router.get('/api/applications', adminMiddleware, applicationController.getApplications);
router.get('/api/applications/:id', adminMiddleware, applicationController.getApplicationById);
router.post('/api/applications', adminMiddleware, applicationController.createApplication);
router.put('/api/applications/:id', adminMiddleware, applicationController.updateApplication);
router.get('/api/staff/applications', staffMiddleware, applicationController.getApplications);
router.get('/api/staff/applications/:id', staffMiddleware, applicationController.getApplicationById);
router.post('/api/staff/applications', staffMiddleware, applicationController.createApplication);
router.put('/api/staff/applications/:id', staffMiddleware, applicationController.updateApplication);

// Legacy repairs route -> redirect to services
router.get('/admin/repairs', adminMiddleware, (req, res) => {
  res.redirect(301, '/admin/services');
});

// Admin pages from All folder
router.get('/admin/services', adminMiddleware, (req, res) => {
  res.render('All/Services', {
    pageTitle: 'MotoParts Services',
    sidebarType: 'admin',
    user: req.user
  });
});

router.get('/admin/customers', adminMiddleware, (req, res) => {
  res.render('All/Customers', {
    pageTitle: 'MotoParts Customers',
    sidebarType: 'admin',
    user: req.user
  });
});

router.get('/admin/applications', adminMiddleware, (req, res) => {
  res.render('All/Applications', {
    pageTitle: 'MotoParts Applications',
    sidebarType: 'admin',
    user: req.user
  });
});

router.get('/admin/billing', adminMiddleware, (req, res) => {
  res.render('All/Billing', {
    pageTitle: 'MotoParts Billing',
    sidebarType: 'admin',
    user: req.user
  });
});

router.get('/admin/report', adminMiddleware, (req, res) => {
  res.render('All/Report', {
    pageTitle: 'MotoParts Report',
    sidebarType: 'admin',
    user: req.user
  });
});

router.get('/admin/archive', adminMiddleware, (req, res) => {
  res.render('All/Archive', {
    pageTitle: 'MotoParts Archive',
    sidebarType: 'admin',
    user: req.user
  });
});

router.get('/admin/logs', adminMiddleware, (req, res) => {
  res.render('Admin/Logs', {
    pageTitle: 'MotorTrade Logs',
    user: req.user
  });
});

// Report API routes
router.get('/api/reports/statistics', reportController.getReportStatistics);
router.get('/api/reports/revenue', reportController.getRevenueData);
router.get('/api/reports/top-motorcycles', reportController.getTopMotorcycles);
router.get('/api/reports/top-staff', reportController.getTopStaff);

// Billing API routes
router.get('/api/billing/statistics', billingController.getBillingStatistics);
router.get('/api/billing/list', billingController.getBillingList);

// Logs API routes
router.get('/api/logs', adminMiddleware, logsController.getLogs);
router.get('/api/logs/:id', adminMiddleware, logsController.getLogById);

// Legacy API routes -> map to services controller for backward compatibility
router.get('/api/admin/repairs', adminMiddleware, servicesController.getServices);
router.get('/api/admin/repairs/:id', adminMiddleware, servicesController.getServiceById);
router.post('/api/admin/repairs', adminMiddleware, servicesController.createService);
router.put('/api/admin/repairs/:id', adminMiddleware, servicesController.updateService);
router.put('/api/admin/repairs/:id/status', adminMiddleware, servicesController.updateServiceStatus);
router.post('/api/admin/repairs/:id/archive', adminMiddleware, servicesController.archiveService);

// Services API routes (shared between admin and staff)
router.get('/api/admin/services', adminMiddleware, servicesController.getServices);
router.get('/api/admin/services/:id', adminMiddleware, servicesController.getServiceById);
router.post('/api/admin/services', adminMiddleware, servicesController.createService);
router.put('/api/admin/services/:id', adminMiddleware, servicesController.updateService);
router.put('/api/admin/services/:id/status', adminMiddleware, servicesController.updateServiceStatus);
router.post('/api/admin/services/:id/archive', adminMiddleware, servicesController.archiveService);

// Print routes
router.get('/print/repair/:id', printController.printService); // Legacy support
router.get('/print/service/:id', printController.printService);

// Legacy staff API routes -> map to services controller for backward compatibility
router.get('/api/staff/repairs', staffMiddleware, servicesController.getServices);
router.get('/api/staff/repairs/:id', staffMiddleware, servicesController.getServiceById);
router.post('/api/staff/repairs', staffMiddleware, servicesController.createService);
router.put('/api/staff/repairs/:id', staffMiddleware, servicesController.updateService);
router.put('/api/staff/repairs/:id/status', staffMiddleware, servicesController.updateServiceStatus);
router.post('/api/staff/repairs/:id/archive', staffMiddleware, servicesController.archiveService);

router.get('/api/staff/services', staffMiddleware, servicesController.getServices);
router.get('/api/staff/services/:id', staffMiddleware, servicesController.getServiceById);
router.post('/api/staff/services', staffMiddleware, servicesController.createService);
router.put('/api/staff/services/:id', staffMiddleware, servicesController.updateService);
router.put('/api/staff/services/:id/status', staffMiddleware, servicesController.updateServiceStatus);
router.post('/api/staff/services/:id/archive', staffMiddleware, servicesController.archiveService);

// Staff routes - Staff can only access views/All folder files
// All staff routes are protected by staffMiddleware
router.get('/staff/dashboard', staffMiddleware, (req, res) => {
  res.render('Staff/Staff-dashboard', {
    pageTitle: 'MotoParts Staff Dashboard',
    user: req.user,
    showSkeletons: req.query.login === 'success'
  });
});

// Legacy repairs route -> redirect to services
router.get('/staff/repairs', staffMiddleware, (req, res) => {
  res.redirect(301, '/staff/services');
});

router.get('/staff/services', staffMiddleware, (req, res) => {
  res.render('All/Services', {
    pageTitle: 'MotoParts Services',
    sidebarType: 'staff',
    user: req.user
  });
});

router.get('/staff/customers', staffMiddleware, (req, res) => {
  res.render('All/Customers', {
    pageTitle: 'MotoParts Customers',
    sidebarType: 'staff',
    user: req.user
  });
});

router.get('/staff/applications', staffMiddleware, (req, res) => {
  res.render('All/Applications', {
    pageTitle: 'MotoParts Applications',
    sidebarType: 'staff',
    user: req.user
  });
});

router.get('/staff/billing', staffMiddleware, (req, res) => {
  res.render('All/Billing', {
    pageTitle: 'MotoParts Billing',
    sidebarType: 'staff',
    user: req.user
  });
});

router.get('/staff/report', staffMiddleware, (req, res) => {
  res.render('All/Report', {
    pageTitle: 'MotoParts Report',
    sidebarType: 'staff',
    user: req.user
  });
});

// Archive API routes
router.get('/api/admin/archive', adminMiddleware, archiveController.getArchivedItems);
router.get('/api/admin/archive/:type/:id', adminMiddleware, archiveController.getArchivedItemDetails);
router.post('/api/admin/archive/:type/:id/restore', adminMiddleware, archiveController.restoreArchivedItem);
router.get('/api/staff/archive', staffMiddleware, archiveController.getArchivedItems);
router.get('/api/staff/archive/:type/:id', staffMiddleware, archiveController.getArchivedItemDetails);
router.post('/api/staff/archive/:type/:id/restore', staffMiddleware, archiveController.restoreArchivedItem);

router.get('/staff/archive', staffMiddleware, (req, res) => {
  res.render('All/Archive', {
    pageTitle: 'MotoParts Archive',
    sidebarType: 'staff',
    user: req.user
  });
});

module.exports = router;

