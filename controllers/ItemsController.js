const { Item, Service } = require('../models');
const { Sequelize } = require('sequelize');
const { Op } = Sequelize;
const { recordLogFromRequest } = require('../utils/activityLogger');

const ITEM_TYPES = [
  'Engine Parts',
  'Electrical Parts',
  'Body Parts',
  'Oils & Fluids',
  'Brakes',
  'Suspension',
  'Tires'
];

const formatItemResponse = item => ({
  id: item.id,
  type: item.type,
  name: item.name,
  quantity: item.quantity,
  price: item.price,
  sold: item.sold || 0,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt
});

const validateItemPayload = ({ type, name, quantity, price }) => {
  const errors = [];
  if (!type || !ITEM_TYPES.includes(type)) {
    errors.push('type');
  }
  if (!name || !name.trim()) {
    errors.push('name');
  }
  if (quantity === undefined || Number.isNaN(Number(quantity)) || Number(quantity) < 0) {
    errors.push('quantity');
  }
  if (price === undefined || Number.isNaN(Number(price)) || Number(price) < 0) {
    errors.push('price');
  }
  return errors;
};

const getItems = async (req, res) => {
  try {
    const items = await Item.findAll({
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: items.map(formatItemResponse)
    });
  } catch (error) {
    console.error('Error fetching items:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch items'
    });
  }
};

const getItemById = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await Item.findByPk(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    res.json({
      success: true,
      data: formatItemResponse(item)
    });
  } catch (error) {
    console.error('Error fetching item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch item'
    });
  }
};

const createItem = async (req, res) => {
  try {
    const { type, name, quantity, price } = req.body || {};
    const validationErrors = validateItemPayload({ type, name, quantity, price });

    if (validationErrors.length) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${validationErrors.join(', ')}.`
      });
    }

    const item = await Item.create({
      type,
      name: name.trim(),
      quantity: Number(quantity),
      price: Number(price),
      sold: 0
    });

    recordLogFromRequest(req, {
      title: 'Inventory Item Added',
      description: `Added ${item.name} (${item.type})`,
      metadata: {
        action: 'create_item',
        itemId: item.id
      }
    });

    res.json({
      success: true,
      message: 'Item created successfully',
      data: formatItemResponse(item)
    });
  } catch (error) {
    console.error('Error creating item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create item'
    });
  }
};

const updateItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await Item.findByPk(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    const { type, name, quantity, price } = req.body || {};
    const validationErrors = validateItemPayload({
      type: type ?? item.type,
      name: name ?? item.name,
      quantity: quantity ?? item.quantity,
      price: price ?? item.price
    });

    if (validationErrors.length) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${validationErrors.join(', ')}.`
      });
    }

    item.type = type ?? item.type;
    item.name = (name ?? item.name).trim();
    item.quantity = Number(quantity ?? item.quantity);
    item.price = Number(price ?? item.price);
    await item.save();

    recordLogFromRequest(req, {
      title: 'Inventory Item Updated',
      description: `Updated ${item.name} (${item.type})`,
      metadata: {
        action: 'update_item',
        itemId: item.id
      }
    });

    res.json({
      success: true,
      message: 'Item updated successfully',
      data: formatItemResponse(item)
    });
  } catch (error) {
    console.error('Error updating item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update item'
    });
  }
};

const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await Item.findByPk(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    await item.destroy();

    recordLogFromRequest(req, {
      title: 'Inventory Item Removed',
      description: `Deleted ${item.name} (${item.type})`,
      metadata: {
        action: 'delete_item',
        itemId: id
      }
    });

    res.json({
      success: true,
      message: 'Item deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete item'
    });
  }
};

const restockItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body || {};
    const additionalQuantity = Number(quantity);

    if (!quantity || Number.isNaN(additionalQuantity) || additionalQuantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be greater than zero'
      });
    }

    const item = await Item.findByPk(id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    item.quantity += additionalQuantity;
    await item.save();

    recordLogFromRequest(req, {
      title: 'Inventory Restocked',
      description: `Restocked ${item.name} by ${additionalQuantity} units`,
      metadata: {
        action: 'restock_item',
        itemId: id,
        addedQuantity: additionalQuantity
      }
    });

    res.json({
      success: true,
      message: 'Item restocked successfully',
      data: formatItemResponse(item)
    });
  } catch (error) {
    console.error('Error restocking item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to restock item'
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

const getServicesByPeriod = async (period) => {
  const where = { is_archive: false };

  if (period && period !== 'all') {
    const dateRange = getDateRangeForPeriod(period);
    if (!dateRange) {
      return [];
    }
    where.createdAt = {
      [Op.between]: [dateRange.startDate, dateRange.endDate]
    };
  }

  return Service.findAll({
    where,
    attributes: ['item', 'createdAt']
  });
};

// Helper function to get items sold count by period (based on service creation date)
const getItemsSoldByPeriod = async (period) => {
  const services = await getServicesByPeriod(period);

  // Count items sold in this period
  const itemSoldCounts = {};
  services.forEach(service => {
    if (!service.item) return;
    
    // Items are stored as comma-separated names (e.g., "Engine Oil, Brake Pad")
    // Split by comma and count each item
    const itemNames = service.item.split(',').map(name => name.trim()).filter(Boolean);
    
    itemNames.forEach(itemName => {
      if (itemName) {
        // Track by name (case-insensitive for better matching)
        const normalizedName = itemName.toLowerCase();
        itemSoldCounts[normalizedName] = (itemSoldCounts[normalizedName] || 0) + 1;
      }
    });
  });

  return itemSoldCounts;
};

// Helper function to track whether an item was availed within the requested period
const getItemUsageMapByPeriod = async (period) => {
  const services = await getServicesByPeriod(period);
  const usageMap = {};

  services.forEach(service => {
    if (!service.item) return;
    const itemNames = service.item.split(',').map(name => name.trim()).filter(Boolean);
    itemNames.forEach(itemName => {
      if (itemName) {
        usageMap[itemName.toLowerCase()] = true;
      }
    });
  });

  return usageMap;
};

const getDashboardStats = async (req, res) => {
  try {
    const {
      mostSoldPeriod = 'month',
      lowStockPeriod = 'month',
      lessSoldPeriod = 'month',
      totalSoldPeriod = 'month'
    } = req.query;

    const allItems = await Item.findAll({
      order: [['sold', 'DESC']]
    });

    // Get service-driven metrics for each period (based on service availment dates)
    const [mostSoldCounts, lessSoldCounts, totalSoldCounts, lowStockUsageMap] = await Promise.all([
      getItemsSoldByPeriod(mostSoldPeriod),
      getItemsSoldByPeriod(lessSoldPeriod),
      getItemsSoldByPeriod(totalSoldPeriod),
      getItemUsageMapByPeriod(lowStockPeriod)
    ]);

    // Calculate stats for each filtered set
    const getMostSold = (soldCounts, allItems) => {
      if (!allItems.length || Object.keys(soldCounts).length === 0) return null;
      
      // Find items with highest sold count in this period
      let maxCount = 0;
      let bestItem = null;

      allItems.forEach(item => {
        const normalizedName = (item.name || '').toLowerCase();
        const count = soldCounts[normalizedName] || 0;
        if (count > maxCount) {
          maxCount = count;
          bestItem = item;
        }
      });

      if (!bestItem || maxCount === 0) return null;

      return {
        name: bestItem.name,
        quantity: maxCount,
        type: bestItem.type
      };
    };

    const getLowStock = (items, usageMap) => {
      if (!items.length || !usageMap || Object.keys(usageMap).length === 0) return null;
      // Filter items that were availed within the selected period and are low on stock
      const lowStockFiltered = items.filter(item => {
        const isLow = (item.quantity || 0) < 10;
        const wasAvailed = usageMap[(item.name || '').toLowerCase()];
        return isLow && wasAvailed;
      });
      if (!lowStockFiltered.length) return null;
      // Sort by quantity (lowest first)
      const sorted = [...lowStockFiltered].sort((a, b) => (a.quantity || 0) - (b.quantity || 0));
      const item = sorted[0];
      return {
        name: item.name,
        quantity: item.quantity || 0,
        type: item.type
      };
    };

    const getLessSold = (soldCounts, allItems) => {
      if (!allItems.length || Object.keys(soldCounts).length === 0) return null;
      
      // Get items with sold counts > 0, sorted by count (lowest first)
      const itemsWithSold = allItems
        .map(item => {
          const normalizedName = (item.name || '').toLowerCase();
          return {
            item,
            count: soldCounts[normalizedName] || 0
          };
        })
        .filter(({ count }) => count > 0)
        .sort((a, b) => a.count - b.count);

      if (itemsWithSold.length === 0) return null;
      
      // Select the item with the lowest sold count
      const selected = itemsWithSold[0];
      
      return {
        name: selected.item.name,
        quantity: selected.count,
        type: selected.item.type
      };
    };

    const getTotalSold = (soldCounts) => {
      return Object.values(soldCounts).reduce((sum, count) => sum + count, 0);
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
        mostSold: getMostSold(mostSoldCounts, allItems),
        lowStock: getLowStock(allItems, lowStockUsageMap),
        lessSold: getLessSold(lessSoldCounts, allItems),
        totalSold: {
          value: getTotalSold(totalSoldCounts),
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

module.exports = {
  getItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  restockItem,
  getDashboardStats,
  ITEM_TYPES
};
