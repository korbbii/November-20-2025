const { Service, Item } = require('../models');
const { recordLogFromRequest } = require('../utils/activityLogger');

const formatMissingFieldsMessage = (fields = []) => {
  if (!fields.length) return '';
  if (fields.length === 1) return fields[0];
  return `${fields.slice(0, -1).join(', ')} and ${fields.slice(-1)}`;
};

// Helper function to process items used in a service and deduct quantities
const processItemsUsage = async (itemsUsedString) => {
  if (!itemsUsedString || !itemsUsedString.trim()) {
    return [];
  }

  const itemsArray = itemsUsedString.split(',').filter(Boolean);
  const processedItems = [];

  for (const itemStr of itemsArray) {
    const trimmed = itemStr.trim();
    if (!trimmed) continue;

    // Parse format: "id:name:price" or just "name"
    if (trimmed.includes(':')) {
      const parts = trimmed.split(':');
      if (parts.length >= 2) {
        const itemId = parseInt(parts[0]);
        if (!isNaN(itemId) && itemId > 0) {
          try {
            const item = await Item.findByPk(itemId);
            if (item) {
              // Deduct 1 unit from quantity and increment sold count
              if (item.quantity > 0) {
                item.quantity = Math.max(0, item.quantity - 1);
                item.sold = (item.sold || 0) + 1;
                await item.save();
                processedItems.push({ id: itemId, name: item.name });
              }
            }
          } catch (error) {
            console.error(`Error processing item ${itemId}:`, error);
          }
        }
      }
    } else {
      // If it's just a name, try to find by name
      try {
        const item = await Item.findOne({
          where: { name: trimmed }
        });
        if (item) {
          if (item.quantity > 0) {
            item.quantity = Math.max(0, item.quantity - 1);
            item.sold = (item.sold || 0) + 1;
            await item.save();
            processedItems.push({ id: item.id, name: item.name });
          }
        }
      } catch (error) {
        console.error(`Error processing item by name "${trimmed}":`, error);
      }
    }
  }

  return processedItems;
};

// Helper function to restore items (for service updates)
const restoreItemsUsage = async (itemsUsedString) => {
  if (!itemsUsedString || !itemsUsedString.trim()) {
    return;
  }

  const itemsArray = itemsUsedString.split(',').filter(Boolean);

  for (const itemStr of itemsArray) {
    const trimmed = itemStr.trim();
    if (!trimmed) continue;

    // Parse format: "id:name:price" or just "name"
    if (trimmed.includes(':')) {
      const parts = trimmed.split(':');
      if (parts.length >= 2) {
        const itemId = parseInt(parts[0]);
        if (!isNaN(itemId) && itemId > 0) {
          try {
            const item = await Item.findByPk(itemId);
            if (item) {
              // Restore 1 unit to quantity and decrement sold count
              item.quantity = (item.quantity || 0) + 1;
              item.sold = Math.max(0, (item.sold || 0) - 1);
              await item.save();
            }
          } catch (error) {
            console.error(`Error restoring item ${itemId}:`, error);
          }
        }
      }
    } else {
      // If it's just a name, try to find by name
      try {
        const item = await Item.findOne({
          where: { name: trimmed }
        });
        if (item) {
          item.quantity = (item.quantity || 0) + 1;
          item.sold = Math.max(0, (item.sold || 0) - 1);
          await item.save();
        }
      } catch (error) {
        console.error(`Error restoring item by name "${trimmed}":`, error);
      }
    }
  }
};

const formatServiceResponse = (service) => {
  // Format service data to match frontend expectations
  let serviceData;
  if (service && typeof service.get === 'function') {
    serviceData = service.get({ plain: true });
  } else {
    serviceData = service || {};
  }
  
  // Calculate items amount from items string if available
  let itemsAmount = 0;
  const itemsString = serviceData.item || '';
  const totalAmount = parseFloat(serviceData.amount) || 0;
  const serviceFee = parseFloat(serviceData.service_fee) || 0;
  
  if (itemsString && itemsString.includes(':')) {
    // Parse format: "id:name:price,id:name:price"
    const items = itemsString.split(',').filter(Boolean);
    itemsAmount = items.reduce((sum, item) => {
      const parts = item.split(':');
      if (parts.length >= 3) {
        const price = parseFloat(parts[2]) || 0;
        return sum + price;
      }
      return sum;
    }, 0);
  } else if (itemsString && totalAmount > 0) {
    // If items are stored as names only, calculate from total - serviceFee
    itemsAmount = Math.max(0, totalAmount - serviceFee);
  }
  
  return {
    id: serviceData.id,
    customer: {
      name: serviceData.customer || 'Unknown Customer',
      contact: serviceData.contact_no || '',
      address: serviceData.address || ''
    },
    motorcycle: {
      brand: serviceData.brand || '',
      type: serviceData.type || '',
      model: serviceData.model || '',
      plateNumber: ''
    },
    item: serviceData.item || '',
    part_repaired: serviceData.part_repaired || '',
    serviceDetails: {
      needs: serviceData.part_repaired || '',
      itemsUsed: serviceData.item || ''
    },
    billing: {
      itemsAmount: itemsAmount,
      serviceFee: parseFloat(serviceData.service_fee) || 0,
      total: parseFloat(serviceData.amount) || 0
    },
    status: serviceData.status || 'pending',
    service_type: serviceData.service_type || 'repair',
    amount: parseFloat(serviceData.amount) || 0,
    service_fee: parseFloat(serviceData.service_fee) || 0, // Include raw service_fee for direct access
    createdAt: serviceData.createdAt,
    updatedAt: serviceData.updatedAt,
    date: serviceData.createdAt
  };
};

const getServices = async (req, res) => {
  try {
    const services = await Service.findAll({
      where: {
        is_archive: false
      },
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: services.map(formatServiceResponse)
    });
  } catch (error) {
    console.error('Error fetching services:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch services'
    });
  }
};

const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const service = await Service.findByPk(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    res.json({
      success: true,
      data: formatServiceResponse(service)
    });
  } catch (error) {
    console.error('Error fetching service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch service'
    });
  }
};

const updateServiceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'done', 'released'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be pending, done, or released.'
      });
    }

    const service = await Service.findByPk(id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    const oldStatus = service.status;
    service.status = status;
    await service.save();

    // Log the status change
    const serviceTypeFormatted = service.service_type ? service.service_type.charAt(0).toUpperCase() + service.service_type.slice(1) : 'Service';
    await recordLogFromRequest(req, {
      title: 'Service Status Updated',
      description: `Updated ${serviceTypeFormatted} service status for ${service.customer || 'Unknown Customer'} from ${oldStatus} to ${status}`,
      metadata: {
        serviceId: service.id,
        customer: service.customer,
        oldStatus: oldStatus,
        newStatus: status,
        serviceType: service.service_type || 'repair'
      }
    });

    res.json({
      success: true,
      message: 'Service status updated successfully.',
      data: formatServiceResponse(service)
    });
  } catch (error) {
    console.error('Error updating service status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update service status'
    });
  }
};

const updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      customer = {},
      motorcycle = {},
      serviceDetails = {},
      billing = {},
      service_type
    } = req.body || {};

    const service = await Service.findByPk(id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    // Store old items to restore if items changed
    const oldItemsUsed = service.item || '';

    // Update service fields
    if (customer.name) service.customer = customer.name.trim();
    if (customer.contact) service.contact_no = customer.contact.trim();
    if (customer.address) service.address = customer.address.trim();
    if (motorcycle.brand) service.brand = motorcycle.brand.trim();
    if (motorcycle.type) service.type = motorcycle.type.trim();
    if (motorcycle.model) service.model = motorcycle.model.trim();
    if (serviceDetails.needs) service.part_repaired = serviceDetails.needs.trim();
    
    // Update items used
    if (serviceDetails.itemsUsed) {
      let itemsDisplay = '';
      
      const itemsArray = serviceDetails.itemsUsed.split(',').filter(Boolean);
      if (itemsArray.length > 0) {
        const firstItem = itemsArray[0].trim();
        if (firstItem.includes(':')) {
          // Extract names for display
          const formattedItems = itemsArray.map(item => {
            const parts = item.trim().split(':');
            if (parts.length >= 2) {
              return parts[1].trim(); // Return just the name for display
            }
            return item.trim();
          }).filter(Boolean);
          itemsDisplay = formattedItems.join(', ');
        } else {
          itemsDisplay = serviceDetails.itemsUsed.trim();
        }
      }
      
      service.item = itemsDisplay || serviceDetails.itemsUsed.trim();
    }
    
    if (billing.serviceFee !== undefined) service.service_fee = Number(billing.serviceFee) || 0;
    if (billing.total !== undefined) service.amount = Number(billing.total) || 0;
    
    // Update service_type if provided
    if (service_type !== undefined) {
      const validServiceTypes = ['repair', 'restoration', 'maintenance'];
      if (validServiceTypes.includes(service_type)) {
        service.service_type = service_type;
      }
    }

    await service.save();

    // Handle item quantity updates
    // If items changed, restore old items and deduct new items
    const newItemsUsed = serviceDetails.itemsUsed || service.item || '';
    if (oldItemsUsed !== newItemsUsed) {
      // Restore old items (if they existed)
      if (oldItemsUsed && oldItemsUsed.trim()) {
        await restoreItemsUsage(oldItemsUsed);
      }
      // Deduct new items
      if (newItemsUsed && newItemsUsed.trim()) {
        await processItemsUsage(serviceDetails.itemsUsed || newItemsUsed);
      }
    }

    // Log the service update
    const serviceTypeFormatted = service.service_type ? service.service_type.charAt(0).toUpperCase() + service.service_type.slice(1) : 'Service';
    await recordLogFromRequest(req, {
      title: 'Service Updated',
      description: `Updated ${serviceTypeFormatted} service record for ${service.customer || 'Unknown Customer'} - ${service.brand || ''} ${service.model || ''}`,
      metadata: {
        serviceId: service.id,
        customer: service.customer,
        motorcycle: `${service.brand || ''} ${service.type || ''} ${service.model || ''}`,
        partRepaired: service.part_repaired,
        amount: service.amount,
        serviceFee: service.service_fee,
        serviceType: service.service_type || 'repair'
      }
    });

    res.json({
      success: true,
      message: 'Service updated successfully.',
      data: formatServiceResponse(service)
    });
  } catch (error) {
    console.error('Error updating service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update service'
    });
  }
};

const archiveService = async (req, res) => {
  try {
    const { id } = req.params;
    const service = await Service.findByPk(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    service.is_archive = true;
    await service.save();

    // Log the service archive
    const serviceTypeFormatted = service.service_type ? service.service_type.charAt(0).toUpperCase() + service.service_type.slice(1) : 'Service';
    await recordLogFromRequest(req, {
      title: 'Service Archived',
      description: `Archived ${serviceTypeFormatted} service record for ${service.customer || 'Unknown Customer'} - ${service.brand || ''} ${service.model || ''}`,
      metadata: {
        serviceId: service.id,
        customer: service.customer,
        motorcycle: `${service.brand || ''} ${service.type || ''} ${service.model || ''}`,
        status: service.status,
        amount: service.amount,
        serviceType: service.service_type || 'repair'
      }
    });

    res.json({
      success: true,
      message: 'Service archived successfully.'
    });
  } catch (error) {
    console.error('Error archiving service:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to archive service'
    });
  }
};

const createService = async (req, res) => {
  try {
    const {
      customer = {},
      motorcycle = {},
      serviceDetails = {},
      billing = {},
      schedule = {},
      service_type = 'repair'
    } = req.body || {};

    // Log received data for debugging
    console.log('Received service data:', {
      customer: { name: customer.name, contact: customer.contact, address: customer.address },
      motorcycle: { brand: motorcycle.brand, type: motorcycle.type, model: motorcycle.model },
      serviceDetails: { needs: serviceDetails.needs, itemsUsed: serviceDetails.itemsUsed },
      billing: { itemsAmount: billing.itemsAmount, serviceFee: billing.serviceFee, total: billing.total }
    });

    const missingFields = [];
    if (!customer.name || !customer.name.trim()) missingFields.push('customer name');
    if (!customer.contact || !customer.contact.trim()) missingFields.push('customer contact');
    if (!customer.address || !customer.address.trim()) missingFields.push('customer address');
    if (!motorcycle.brand || !motorcycle.brand.trim()) missingFields.push('motorcycle brand');
    if (!motorcycle.type || !motorcycle.type.trim()) missingFields.push('motorcycle type');
    if (!motorcycle.model || !motorcycle.model.trim()) missingFields.push('motorcycle model');
    if (!serviceDetails.needs || !serviceDetails.needs.trim()) missingFields.push('service needs');
    if (!serviceDetails.itemsUsed || !serviceDetails.itemsUsed.trim()) missingFields.push('items used');
    
    // Check if itemsAmount is a valid number (can be 0)
    const itemsAmount = Number(billing.itemsAmount);
    if (isNaN(itemsAmount) || billing.itemsAmount === undefined || billing.itemsAmount === null) {
      missingFields.push('items amount');
    }
    
    // Check if serviceFee is a valid number (can be 0)
    const serviceFee = Number(billing.serviceFee);
    if (isNaN(serviceFee) || billing.serviceFee === undefined || billing.serviceFee === null) {
      missingFields.push('service fee');
    }

    if (missingFields.length) {
      console.log('Validation failed. Missing fields:', missingFields);
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${formatMissingFieldsMessage(missingFields)}.`
      });
    }

    // Format items for display
    let itemsDisplay = '';
    
    if (serviceDetails.itemsUsed && serviceDetails.itemsUsed.trim()) {
      const itemsArray = serviceDetails.itemsUsed.split(',').filter(Boolean);
      
      if (itemsArray.length > 0) {
        // Check if items are in "id:name:price" format
        const firstItem = itemsArray[0].trim();
        if (firstItem.includes(':')) {
          // Extract names for display
          const formattedItems = itemsArray.map(item => {
            const parts = item.trim().split(':');
            if (parts.length >= 2) {
              return parts[1].trim(); // Return just the name for display
            }
            return item.trim();
          }).filter(Boolean);
          itemsDisplay = formattedItems.join(', ');
        } else {
          // Items are already in name format
          itemsDisplay = serviceDetails.itemsUsed.trim();
        }
      }
    }

    // Validate service_type
    const validServiceTypes = ['repair', 'restoration', 'maintenance'];
    const finalServiceType = validServiceTypes.includes(service_type) ? service_type : 'repair';

    const newService = await Service.create({
      customer: customer.name.trim(),
      contact_no: customer.contact.trim(),
      address: customer.address.trim(),
      brand: motorcycle.brand.trim(),
      type: motorcycle.type.trim(),
      model: motorcycle.model.trim(),
      part_repaired: serviceDetails.needs.trim(),
      item: itemsDisplay || serviceDetails.itemsUsed.trim() || null,
      status: 'pending',
      service_fee: Number(billing.serviceFee) || 0,
      amount: Number(billing.total) || 0,
      service_type: finalServiceType,
      is_archive: false
    });

    // Process items usage - deduct quantities and increment sold counts
    if (serviceDetails.itemsUsed && serviceDetails.itemsUsed.trim()) {
      await processItemsUsage(serviceDetails.itemsUsed);
    }

    // Log the service creation
    const serviceTypeFormatted = finalServiceType.charAt(0).toUpperCase() + finalServiceType.slice(1);
    await recordLogFromRequest(req, {
      title: 'New Service Created',
      description: `Created a new ${serviceTypeFormatted} service record for ${customer.name.trim()} - ${motorcycle.brand.trim()} ${motorcycle.model.trim()}. Items: ${itemsDisplay || 'N/A'}. Total amount: ₱${Number(billing.total).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      metadata: {
        serviceId: newService.id,
        customer: customer.name.trim(),
        motorcycle: `${motorcycle.brand.trim()} ${motorcycle.type.trim()} ${motorcycle.model.trim()}`,
        itemsUsed: itemsDisplay || serviceDetails.itemsUsed.trim(),
        partRepaired: serviceDetails.needs.trim(),
        amount: Number(billing.total),
        serviceFee: Number(billing.serviceFee),
        status: 'pending',
        serviceType: finalServiceType
      }
    });

    res.status(201).json({
      success: true,
      message: 'Service draft saved successfully.',
      data: formatServiceResponse(newService)
    });
  } catch (error) {
    console.error('Error creating service:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create service record.'
    });
  }
};

module.exports = {
  getServices,
  getServiceById,
  createService,
  updateService,
  updateServiceStatus,
  archiveService
};

