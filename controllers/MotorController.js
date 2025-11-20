const { Motorcycle } = require('../models');
const { Sequelize } = require('sequelize');
const { Op } = Sequelize;
const { recordLogFromRequest } = require('../utils/activityLogger');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const uploadDir = path.join(__dirname, '../public/uploads/motorcycles');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'motorcycle-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
    }
  }
});

const MOTORCYCLE_STATUSES = ['brandnew', 'secondhand'];

const formatMotorcycleResponse = motorcycle => ({
  id: motorcycle.id,
  brand: motorcycle.brand,
  model: motorcycle.model,
  type: motorcycle.type,
  price: parseFloat(motorcycle.price) || 0,
  stock: motorcycle.stock || 0,
  sold: motorcycle.sold || 0,
  image: motorcycle.image || null,
  color: motorcycle.color || null,
  chasis_num: motorcycle.chasis_num || null,
  plate_num: motorcycle.plate_num || null,
  motorcycle_status: motorcycle.motorcycle_status || 'brandnew',
  createdAt: motorcycle.createdAt,
  updatedAt: motorcycle.updatedAt
});

const validateMotorcyclePayload = ({ brand, model, type, price, stock, color, chasis_num, plate_num, motorcycle_status }) => {
  const errors = [];
  if (!brand || !brand.trim()) {
    errors.push('brand');
  }
  if (!model || !model.trim()) {
    errors.push('model');
  }
  if (!type || !type.trim()) {
    errors.push('type');
  }
  if (price === undefined || price === null || Number.isNaN(Number(price)) || Number(price) < 0) {
    errors.push('price');
  }
  if (stock === undefined || stock === null || Number.isNaN(Number(stock)) || Number(stock) < 0) {
    errors.push('stock');
  }
  if (!motorcycle_status || !MOTORCYCLE_STATUSES.includes(motorcycle_status)) {
    errors.push('motorcycle_status');
  }
  return errors;
};

const normalizeStatusFilter = (status) => {
  if (!status) return null;
  const normalized = status.toString().toLowerCase().replace(/\s|_/g, '');
  if (MOTORCYCLE_STATUSES.includes(normalized)) {
    return normalized;
  }
  return null;
};

const getAllMotorcycles = async (req, res) => {
  try {
    const { status } = req.query || {};
    const normalizedStatus = normalizeStatusFilter(status);
    const queryOptions = {
      order: [['createdAt', 'DESC']]
    };

    if (normalizedStatus) {
      queryOptions.where = { motorcycle_status: normalizedStatus };
    }

    const motorcycles = await Motorcycle.findAll(queryOptions);

    res.json({
      success: true,
      data: motorcycles.map(formatMotorcycleResponse)
    });
  } catch (error) {
    console.error('Error fetching motorcycles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch motorcycles'
    });
  }
};

const getMotorcycleById = async (req, res) => {
  try {
    const { id } = req.params;
    const motorcycle = await Motorcycle.findByPk(id);

    if (!motorcycle) {
      return res.status(404).json({
        success: false,
        message: 'Motorcycle not found'
      });
    }

    res.json({
      success: true,
      data: formatMotorcycleResponse(motorcycle)
    });
  } catch (error) {
    console.error('Error fetching motorcycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch motorcycle'
    });
  }
};

const createMotorcycle = async (req, res) => {
  try {
    const {
      brand,
      model,
      type,
      price,
      stock,
      color,
      chasis_num,
      plate_num,
      motorcycle_status
    } = req.body || {};
    const normalizedStatus = (motorcycle_status || 'brandnew').toString().toLowerCase();
    const validationErrors = validateMotorcyclePayload({
      brand,
      model,
      type,
      price,
      stock,
      color,
      chasis_num,
      plate_num,
      motorcycle_status: MOTORCYCLE_STATUSES.includes(normalizedStatus) ? normalizedStatus : undefined
    });

    if (validationErrors.length) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${validationErrors.join(', ')}.`
      });
    }

    let imagePath = null;
    if (req.file) {
      imagePath = `/uploads/motorcycles/${req.file.filename}`;
    }

    const motorcycle = await Motorcycle.create({
      brand: brand.trim(),
      model: model.trim(),
      type: type.trim(),
      price: Number(price),
      stock: Number(stock),
      sold: 0,
      image: imagePath,
      color: color ? color.trim() : null,
      chasis_num: chasis_num ? chasis_num.trim() : null,
      plate_num: plate_num ? plate_num.trim() : null,
      motorcycle_status: MOTORCYCLE_STATUSES.includes(normalizedStatus) ? normalizedStatus : 'brandnew'
    });

    recordLogFromRequest(req, {
      title: 'Motorcycle Added',
      description: `Added ${motorcycle.brand} ${motorcycle.model}`,
      metadata: {
        action: 'create_motorcycle',
        motorcycleId: motorcycle.id
      }
    });

    res.json({
      success: true,
      message: 'Motorcycle created successfully',
      data: formatMotorcycleResponse(motorcycle)
    });
  } catch (error) {
    console.error('Error creating motorcycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create motorcycle'
    });
  }
};

const updateMotorcycle = async (req, res) => {
  try {
    const { id } = req.params;
    const motorcycle = await Motorcycle.findByPk(id);

    if (!motorcycle) {
      return res.status(404).json({
        success: false,
        message: 'Motorcycle not found'
      });
    }

    const {
      brand,
      model,
      type,
      price,
      stock,
      color,
      chasis_num,
      plate_num,
      motorcycle_status
    } = req.body || {};
    const validationErrors = validateMotorcyclePayload({
      brand: brand ?? motorcycle.brand,
      model: model ?? motorcycle.model,
      type: type ?? motorcycle.type,
      price: price ?? motorcycle.price,
      stock: stock ?? motorcycle.stock,
      color: color ?? motorcycle.color,
      chasis_num: chasis_num ?? motorcycle.chasis_num,
      plate_num: plate_num ?? motorcycle.plate_num,
      motorcycle_status: motorcycle_status ?? motorcycle.motorcycle_status
    });

    if (validationErrors.length) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${validationErrors.join(', ')}.`
      });
    }

    // Handle image upload
    if (req.file) {
      // Delete old image if it exists
      if (motorcycle.image) {
        const oldImagePath = path.join(__dirname, '../public', motorcycle.image);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      motorcycle.image = `/uploads/motorcycles/${req.file.filename}`;
    }

    motorcycle.brand = brand ? brand.trim() : motorcycle.brand;
    motorcycle.model = model ? model.trim() : motorcycle.model;
    motorcycle.type = type ? type.trim() : motorcycle.type;
    motorcycle.price = price !== undefined ? Number(price) : motorcycle.price;
    motorcycle.stock = stock !== undefined ? Number(stock) : motorcycle.stock;
    motorcycle.color = color !== undefined ? (color ? color.trim() : null) : motorcycle.color;
    motorcycle.chasis_num = chasis_num !== undefined ? (chasis_num ? chasis_num.trim() : null) : motorcycle.chasis_num;
    motorcycle.plate_num = plate_num !== undefined ? (plate_num ? plate_num.trim() : null) : motorcycle.plate_num;
    if (motorcycle_status !== undefined) {
      const normalizedStatus = motorcycle_status.toString().toLowerCase();
      motorcycle.motorcycle_status = MOTORCYCLE_STATUSES.includes(normalizedStatus)
        ? normalizedStatus
        : motorcycle.motorcycle_status;
    }

    await motorcycle.save();

    recordLogFromRequest(req, {
      title: 'Motorcycle Updated',
      description: `Updated ${motorcycle.brand} ${motorcycle.model}`,
      metadata: {
        action: 'update_motorcycle',
        motorcycleId: motorcycle.id
      }
    });

    res.json({
      success: true,
      message: 'Motorcycle updated successfully',
      data: formatMotorcycleResponse(motorcycle)
    });
  } catch (error) {
    console.error('Error updating motorcycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update motorcycle'
    });
  }
};

const deleteMotorcycle = async (req, res) => {
  try {
    const { id } = req.params;
    const motorcycle = await Motorcycle.findByPk(id);

    if (!motorcycle) {
      return res.status(404).json({
        success: false,
        message: 'Motorcycle not found'
      });
    }

    // Delete associated image file
    if (motorcycle.image) {
      const imagePath = path.join(__dirname, '../public', motorcycle.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    const motorcycleInfo = `${motorcycle.brand} ${motorcycle.model}`;
    await motorcycle.destroy();

    recordLogFromRequest(req, {
      title: 'Motorcycle Removed',
      description: `Deleted ${motorcycleInfo}`,
      metadata: {
        action: 'delete_motorcycle',
        motorcycleId: id
      }
    });

    res.json({
      success: true,
      message: 'Motorcycle deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting motorcycle:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete motorcycle'
    });
  }
};

const getDateRangeForPeriod = (period) => {
  const now = new Date();
  const startDate = new Date();

  switch (period) {
    case 'day':
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'week':
      startDate.setDate(now.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'month':
      startDate.setMonth(now.getMonth() - 1);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'year':
      startDate.setFullYear(now.getFullYear() - 1);
      startDate.setHours(0, 0, 0, 0);
      break;
    default:
      return null;
  }

  return { startDate, endDate: now };
};

const getMotorcyclesByPeriod = async (period) => {
  const where = {};

  if (period && period !== 'all') {
    const dateRange = getDateRangeForPeriod(period);
    if (dateRange) {
      where.createdAt = {
        [Op.between]: [dateRange.startDate, dateRange.endDate]
      };
    }
  }

  return Motorcycle.findAll({
    where,
    order: [['createdAt', 'DESC']]
  });
};

const getDashboardStats = async (req, res) => {
  try {
    const {
      mostSoldPeriod = 'month',
      lowStockPeriod = 'month',
      lessSoldPeriod = 'month',
      totalSoldPeriod = 'month'
    } = req.query;

    // Get motorcycles filtered by each period
    const [mostSoldMotorcycles, lowStockMotorcycles, lessSoldMotorcycles, totalSoldMotorcycles] = await Promise.all([
      getMotorcyclesByPeriod(mostSoldPeriod),
      getMotorcyclesByPeriod(lowStockPeriod),
      getMotorcyclesByPeriod(lessSoldPeriod),
      getMotorcyclesByPeriod(totalSoldPeriod)
    ]);

    // Get all motorcycles for low stock (since low stock should check all inventory)
    const allMotorcycles = await Motorcycle.findAll({
      order: [['stock', 'ASC']]
    });

    const getMostSold = (motorcycles) => {
      if (!motorcycles.length) return null;
      
      // Find motorcycle with highest sold count in this period
      const sorted = [...motorcycles].sort((a, b) => (b.sold || 0) - (a.sold || 0));
      const topMotorcycle = sorted[0];
      
      if (!topMotorcycle || (topMotorcycle.sold || 0) === 0) return null;

      return {
        name: `${topMotorcycle.brand} ${topMotorcycle.model}`,
        quantity: topMotorcycle.sold || 0,
        brand: topMotorcycle.brand,
        model: topMotorcycle.model
      };
    };

    const getLowStock = (motorcycles) => {
      // Filter low stock motorcycles (stock < 10)
      const lowStockItems = allMotorcycles.filter(m => (m.stock || 0) < 10);
      
      if (!lowStockItems.length) return null;
      
      // Among low stock items, prefer those created in the period
      const periodIds = new Set(motorcycles.map(m => m.id));
      const lowStockInPeriod = lowStockItems.filter(m => periodIds.has(m.id));
      
      // Use low stock items from period if available, otherwise use all low stock items
      const itemsToCheck = lowStockInPeriod.length > 0 ? lowStockInPeriod : lowStockItems;
      const sorted = [...itemsToCheck].sort((a, b) => (a.stock || 0) - (b.stock || 0));
      
      return {
        name: `${sorted[0].brand} ${sorted[0].model}`,
        quantity: sorted[0].stock || 0,
        brand: sorted[0].brand,
        model: sorted[0].model
      };
    };

    const getLessSold = (motorcycles) => {
      if (!motorcycles.length) return null;
      
      // Get motorcycles with sold counts > 0, sorted by count (lowest first)
      const motorcyclesWithSold = motorcycles
        .filter(m => (m.sold || 0) > 0)
        .sort((a, b) => (a.sold || 0) - (b.sold || 0));

      if (motorcyclesWithSold.length === 0) return null;

      const leastSold = motorcyclesWithSold[0];
      return {
        name: `${leastSold.brand} ${leastSold.model}`,
        quantity: leastSold.sold || 0,
        brand: leastSold.brand,
        model: leastSold.model
      };
    };

    const getTotalSold = (motorcycles) => {
      // Sum all sold counts for motorcycles in this period
      return motorcycles.reduce((sum, m) => sum + (m.sold || 0), 0);
    };

    const periodLabels = {
      day: 'Today',
      week: 'This week',
      month: 'This month',
      year: 'This year',
      all: 'All time'
    };

    res.json({
      success: true,
      data: {
        mostSold: getMostSold(mostSoldMotorcycles),
        lowStock: getLowStock(lowStockMotorcycles),
        lessSold: getLessSold(lessSoldMotorcycles),
        totalSold: {
          value: getTotalSold(totalSoldMotorcycles),
          label: periodLabels[totalSoldPeriod] || 'This month'
        }
      }
    });
  } catch (error) {
    console.error('Error generating dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load dashboard statistics'
    });
  }
};

// Export multer upload middleware for use in routes
const uploadMiddleware = upload.single('image');

module.exports = {
  getAllMotorcycles,
  getMotorcycleById,
  createMotorcycle,
  updateMotorcycle,
  deleteMotorcycle,
  getDashboardStats,
  uploadMiddleware
};
