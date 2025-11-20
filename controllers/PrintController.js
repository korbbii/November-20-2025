const { Service } = require('../models');

const printService = async (req, res) => {
  try {
    const { id } = req.params;
    const service = await Service.findByPk(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    // Format service data for printing
    const serviceData = {
      id: service.id,
      customer: {
        name: service.customer || 'Unknown Customer',
        contact: service.contact_no || '—',
        address: service.address || '—'
      },
      motorcycle: {
        brand: service.brand || '—',
        type: service.type || '—',
        model: service.model || '—'
      },
      part_repaired: service.part_repaired || '—',
      items: service.item || '—',
      status: service.status || 'pending',
      service_fee: parseFloat(service.service_fee) || 0,
      amount: parseFloat(service.amount) || 0,
      createdAt: service.createdAt,
      updatedAt: service.updatedAt
    };

    res.render('Layout/Print', {
      service: serviceData,
      pageTitle: `Service Invoice #${service.id}`
    });
  } catch (error) {
    console.error('Error fetching service for print:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load service details for printing'
    });
  }
};

module.exports = {
  printService
};

