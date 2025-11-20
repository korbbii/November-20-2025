const { Service, Customer, Billing, Application, Item, Motorcycle, Log } = require('../models');
const { recordLogFromRequest } = require('../utils/activityLogger');
const { Op } = require('sequelize');

// Helper function to find who archived an item by querying logs
const findArchivedBy = async (itemId, type) => {
  try {
    // Map type to metadata field names used in logs
    const metadataFieldMap = {
      service: 'serviceId',
      repair: 'serviceId', // Legacy support
      customer: 'customerId',
      billing: 'billingId',
      transaction: 'transactionId',
      part: 'itemId',
      item: 'itemId',
      motorcycle: 'motorcycleId',
      application: 'applicationId'
    };

    const metadataField = metadataFieldMap[type] || 'itemId';
    
    // Map type to log title patterns
    const titlePatterns = {
      service: 'Service Archived',
      repair: 'Service Archived', // Legacy support
      customer: 'Customer Archived',
      billing: 'Billing Archived',
      transaction: 'Transaction Archived',
      part: 'Item Archived',
      item: 'Item Archived',
      motorcycle: 'Motorcycle Archived',
      application: 'Application Archived'
    };

    const titlePattern = titlePatterns[type] || 'Archived';

    // Query logs to find archive action
    // First, get all logs with matching title pattern
    const logs = await Log.findAll({
      where: {
        title: {
          [Op.like]: `%${titlePattern}%`
        }
      },
      order: [['createdAt', 'DESC']]
    });

    // Filter logs by checking metadata JSON for matching item ID
    const matchingLog = logs.find(log => {
      if (!log.metadata) return false;
      
      const metadata = typeof log.metadata === 'string' 
        ? JSON.parse(log.metadata) 
        : log.metadata;
      
      // Check for the specific metadata field (e.g., repairId, customerId)
      if (metadata[metadataField] === itemId || metadata[metadataField] === String(itemId)) {
        return true;
      }
      
      // Also check for generic itemId field
      if (metadata.itemId === itemId || metadata.itemId === String(itemId)) {
        return true;
      }
      
      return false;
    });

    return matchingLog ? matchingLog.userName : 'System';
  } catch (error) {
    console.error('Error finding archived by user:', error);
    return 'System';
  }
};

// Format archived item for display
const formatArchivedItem = (item, type, archivedBy = 'System') => {
  const baseItem = {
    id: item.id,
    type: type,
    archivedAt: item.updatedAt || item.createdAt,
    archivedBy: archivedBy
  };

  switch (type) {
    case 'service':
    case 'repair': // Legacy support
      return {
        ...baseItem,
        name: `Service - ${item.customer || 'Unknown Customer'}`,
        description: `${item.brand || ''} ${item.model || ''} - ${item.part_repaired || 'Service'}`,
        details: {
          customer: item.customer,
          contact: item.contact_no,
          motorcycle: `${item.brand || ''} ${item.type || ''} ${item.model || ''}`,
          items: item.item,
          amount: item.amount,
          status: item.status
        }
      };
    
    case 'customer':
      return {
        ...baseItem,
        name: `Customer - ${item.name || 'Unknown'}`,
        description: item.email || item.contact || 'No contact info',
        details: {
          name: item.name,
          email: item.email,
          contact: item.contact,
          address: item.address
        }
      };
    
    case 'billing':
      return {
        ...baseItem,
        name: `Billing - ${item.invoiceNumber || `#${item.id}`}`,
        description: `Amount: ₱${parseFloat(item.amount || 0).toFixed(2)}`,
        details: {
          invoiceNumber: item.invoiceNumber,
          amount: item.amount,
          status: item.status,
          dueDate: item.dueDate
        }
      };
    
    case 'transaction':
      // Assuming transactions might be in Billing or a separate model
      return {
        ...baseItem,
        name: `Transaction - ${item.transactionNumber || `#${item.id}`}`,
        description: `Amount: ₱${parseFloat(item.amount || 0).toFixed(2)}`,
        details: {
          transactionNumber: item.transactionNumber,
          amount: item.amount,
          type: item.type,
          status: item.status
        }
      };
    
    case 'part':
    case 'item':
      return {
        ...baseItem,
        name: `Item - ${item.name || 'Unknown'}`,
        description: `${item.type || 'Item'} - Stock: ${item.quantity || 0}`,
        details: {
          name: item.name,
          type: item.type,
          quantity: item.quantity,
          price: item.price
        }
      };
    
    case 'motorcycle':
      return {
        ...baseItem,
        name: `Motorcycle - ${item.brand || ''} ${item.model || ''}`,
        description: `${item.type || ''} - Stock: ${item.stock || 0}`,
        details: {
          brand: item.brand,
          model: item.model,
          type: item.type,
          price: item.price,
          stock: item.stock
        }
      };
    
    case 'application':
      return {
        ...baseItem,
        name: `Application - #${item.id}`,
        description: `Application ID: ${item.id}`,
        details: {
          id: item.id,
          status: item.status
        }
      };
    
    default:
      return {
        ...baseItem,
        name: `Archived Item #${item.id}`,
        description: 'No description available',
        details: item
      };
  }
};

const buildRestoreDescription = (type, item) => {
  switch (type) {
    case 'service':
    case 'repair': // Legacy support
      return `Restored service record for ${item.customer || 'Unknown Customer'} - ${(item.brand || '')} ${(item.model || '')}`.trim();
    case 'customer':
      return `Restored customer record for ${item.name || 'Unknown Customer'}`;
    case 'billing':
      return `Restored billing record ${item.invoiceNumber ? `Invoice #${item.invoiceNumber}` : `ID ${item.id}`}`;
    case 'transaction':
      return `Restored transaction ${item.transactionNumber ? `#${item.transactionNumber}` : `ID ${item.id}`}`;
    case 'part':
    case 'item':
      return `Restored inventory item ${item.name || `ID ${item.id}`}`;
    case 'motorcycle':
      return `Restored motorcycle ${(item.brand || '')} ${(item.model || '')}`.trim();
    case 'application':
      return `Restored application #${item.id}`;
    default:
      return `Restored ${type} with ID ${item.id}`;
  }
};

// Get archived items with filters
const getArchivedItems = async (req, res) => {
  try {
    const { 
      type, 
      search, 
      dateFrom, 
      dateTo, 
      page = 1, 
      limit = 10 
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const whereClause = {
      is_archive: true
    };

    // Add date filter if provided
    if (dateFrom || dateTo) {
      whereClause.updatedAt = {};
      if (dateFrom) {
        whereClause.updatedAt[Op.gte] = new Date(dateFrom);
      }
      if (dateTo) {
        whereClause.updatedAt[Op.lte] = new Date(dateTo + 'T23:59:59');
      }
    }

    let results = [];
    let total = 0;

    // If type is specified, query that specific model
    if (type) {
      let Model;
      let searchFields = [];

      switch (type) {
        case 'service':
        case 'repair': // Legacy support
          Model = Service;
          searchFields = ['customer', 'brand', 'model', 'part_repaired', 'item'];
          break;
        case 'customer':
          Model = Customer;
          searchFields = ['name', 'email', 'contact', 'address'];
          break;
        case 'billing':
          Model = Billing;
          searchFields = ['invoiceNumber', 'status'];
          break;
        case 'transaction':
          // Assuming transactions are in Billing
          Model = Billing;
          searchFields = ['transactionNumber', 'type', 'status'];
          break;
        case 'part':
        case 'item':
          Model = Item;
          searchFields = ['name', 'type'];
          break;
        case 'motorcycle':
          Model = Motorcycle;
          searchFields = ['brand', 'model', 'type'];
          break;
        case 'application':
          Model = Application;
          searchFields = [];
          break;
        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid archive type'
          });
      }

      // Add search filter
      if (search && searchFields.length > 0) {
        whereClause[Op.or] = searchFields.map(field => ({
          [field]: {
            [Op.like]: `%${search}%`
          }
        }));
      }

      const { count, rows } = await Model.findAndCountAll({
        where: whereClause,
        order: [['updatedAt', 'DESC']],
        limit: parseInt(limit),
        offset: offset
      });

      total = count;
      
      // Fetch archived by users from logs for all items
      const archivedByPromises = rows.map(item => findArchivedBy(item.id, type));
      const archivedByUsers = await Promise.all(archivedByPromises);
      
      results = rows.map((item, index) => 
        formatArchivedItem(item, type, archivedByUsers[index])
      );
    } else {
      // Get all archived items from all models
      const promises = [
        Service.findAndCountAll({
          where: { ...whereClause, ...(search ? { customer: { [Op.like]: `%${search}%` } } : {}) },
          order: [['updatedAt', 'DESC']],
          limit: parseInt(limit),
          offset: offset
        }),
        Customer.findAndCountAll({
          where: { ...whereClause, ...(search ? { name: { [Op.like]: `%${search}%` } } : {}) },
          order: [['updatedAt', 'DESC']],
          limit: parseInt(limit),
          offset: offset
        }),
        Billing.findAndCountAll({
          where: whereClause,
          order: [['updatedAt', 'DESC']],
          limit: parseInt(limit),
          offset: offset
        }),
        Application.findAndCountAll({
          where: whereClause,
          order: [['updatedAt', 'DESC']],
          limit: parseInt(limit),
          offset: offset
        })
      ];

      const [services, customers, billings, applications] = await Promise.all(promises);

      // Fetch archived by users from logs for all items
      const serviceArchivedBy = await Promise.all(
        services.rows.map(item => findArchivedBy(item.id, 'service'))
      );
      const customerArchivedBy = await Promise.all(
        customers.rows.map(item => findArchivedBy(item.id, 'customer'))
      );
      const billingArchivedBy = await Promise.all(
        billings.rows.map(item => findArchivedBy(item.id, 'billing'))
      );
      const applicationArchivedBy = await Promise.all(
        applications.rows.map(item => findArchivedBy(item.id, 'application'))
      );

      // Combine all results with archived by users
      results = [
        ...services.rows.map((item, index) => 
          formatArchivedItem(item, 'service', serviceArchivedBy[index])
        ),
        ...customers.rows.map((item, index) => 
          formatArchivedItem(item, 'customer', customerArchivedBy[index])
        ),
        ...billings.rows.map((item, index) => 
          formatArchivedItem(item, 'billing', billingArchivedBy[index])
        ),
        ...applications.rows.map((item, index) => 
          formatArchivedItem(item, 'application', applicationArchivedBy[index])
        )
      ];

      // Sort by archivedAt (most recent first)
      results.sort((a, b) => new Date(b.archivedAt) - new Date(a.archivedAt));

      // Apply pagination to combined results
      total = results.length;
      results = results.slice(offset, offset + parseInt(limit));
    }

    res.json({
      success: true,
      data: results,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching archived items:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch archived items'
    });
  }
};

// Restore archived item
const restoreArchivedItem = async (req, res) => {
  try {
    const { type, id } = req.params;

    let Model;
    switch (type) {
      case 'service':
      case 'repair': // Legacy support
        Model = Service;
        break;
      case 'customer':
        Model = Customer;
        break;
      case 'billing':
        Model = Billing;
        break;
      case 'transaction':
        Model = Billing;
        break;
      case 'part':
      case 'item':
        Model = Item;
        break;
      case 'motorcycle':
        Model = Motorcycle;
        break;
      case 'application':
        Model = Application;
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid archive type'
        });
    }

    const item = await Model.findByPk(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    if (!item.is_archive) {
      return res.status(400).json({
        success: false,
        message: 'Item is not archived'
      });
    }

    item.is_archive = false;
    await item.save();

    const description = buildRestoreDescription(type, item);

    // Log the restore action
    await recordLogFromRequest(req, {
      title: `${type.charAt(0).toUpperCase() + type.slice(1)} Restored`,
      description,
      metadata: {
        itemId: id,
        type: type,
        item: item.get ? item.get({ plain: true }) : item
      }
    });

    res.json({
      success: true,
      message: `${type.charAt(0).toUpperCase() + type.slice(1)} restored successfully`,
      data: item
    });
  } catch (error) {
    console.error('Error restoring archived item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to restore archived item'
    });
  }
};

// Get archived item details
const getArchivedItemDetails = async (req, res) => {
  try {
    const { type, id } = req.params;

    let Model;
    switch (type) {
      case 'service':
      case 'repair': // Legacy support
        Model = Service;
        break;
      case 'customer':
        Model = Customer;
        break;
      case 'billing':
        Model = Billing;
        break;
      case 'transaction':
        Model = Billing;
        break;
      case 'part':
      case 'item':
        Model = Item;
        break;
      case 'motorcycle':
        Model = Motorcycle;
        break;
      case 'application':
        Model = Application;
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid archive type'
        });
    }

    const item = await Model.findByPk(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    if (!item.is_archive) {
      return res.status(400).json({
        success: false,
        message: 'Item is not archived'
      });
    }

    // Find who archived this item
    const archivedBy = await findArchivedBy(item.id, type);

    res.json({
      success: true,
      data: formatArchivedItem(item, type, archivedBy)
    });
  } catch (error) {
    console.error('Error fetching archived item details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch archived item details'
    });
  }
};

module.exports = {
  getArchivedItems,
  restoreArchivedItem,
  getArchivedItemDetails
};

