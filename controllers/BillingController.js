// Billing Controller - Handles billing data fetching from Application and Service models

const {
  Application,
  ApplicationBilling,
  ApplicationPersonalDetails,
  ApplicationReferralInfo,
  ApplicationMotorcycle,
  Motorcycle,
  Service
} = require('../models');
const { Op } = require('sequelize');

// Helper function to get date range based on period
const getDateRange = (period) => {
  const now = new Date();
  let startDate, endDate;

  switch (period) {
    case 'day':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      break;
    case 'week':
      const dayOfWeek = now.getDay();
      const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Monday
      startDate = new Date(now.getFullYear(), now.getMonth(), diff);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6);
      endDate.setHours(23, 59, 59, 999);
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      break;
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  return { startDate, endDate };
};

// Helper function to format applicant name
const formatApplicantName = (personalDetails, referralInfo) => {
  if (personalDetails) {
    const parts = [
      personalDetails.firstName,
      personalDetails.middleName,
      personalDetails.lastName
    ].filter(Boolean);
    if (parts.length) {
      return parts.join(' ');
    }
  }
  return referralInfo?.name || 'Unknown';
};

exports.getBillingStatistics = async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    const { startDate, endDate } = getDateRange(period);

    // Query Applications (Motors) with billing
    const applications = await Application.findAll({
      where: {
        is_archive: false
      },
      include: [
        {
          model: ApplicationBilling,
          as: 'billing',
          required: true,
          where: {
            createdAt: {
              [Op.between]: [startDate, endDate]
            }
          }
        },
        {
          model: ApplicationPersonalDetails,
          as: 'personalDetails'
        },
        {
          model: ApplicationReferralInfo,
          as: 'referralInfo'
        }
      ]
    });

    // Query Services
    const services = await Service.findAll({
      where: {
        is_archive: false,
        createdAt: {
          [Op.between]: [startDate, endDate]
        }
      }
    });

    // Calculate statistics from Applications
    let totalReceived = 0;
    let receivableAmount = 0;
    let installmentCount = 0;
    let cashCount = 0;

    applications.forEach(app => {
      const billing = app.billing;
      if (!billing) return;

      const paymentMethod = billing.payment_method || 'cash';
      const downpayment = parseFloat(billing.downpayment) || 0;
      const loanAmount = parseFloat(billing.loan_amount) || 0;

      if (paymentMethod === 'cash') {
        totalReceived += downpayment || loanAmount;
        cashCount++;
      } else if (paymentMethod === 'installment') {
        // For installments, downpayment is what's received
        totalReceived += downpayment;
        // Remaining is receivable (loan amount - downpayment)
        receivableAmount += (loanAmount - downpayment);
        installmentCount++;
      }
    });

    // Calculate statistics from Services (all are cash payments)
    services.forEach(service => {
      const amount = parseFloat(service.amount) || 0;
      totalReceived += amount;
      cashCount++;
    });

    res.json({
      success: true,
      data: {
        totalReceived: totalReceived || 0,
        receivableAmount: receivableAmount || 0,
        installmentCount: installmentCount || 0,
        cashCount: cashCount || 0
      }
    });
  } catch (error) {
    console.error('Error fetching billing statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching billing statistics',
      error: error.message
    });
  }
};

exports.getBillingList = async (req, res) => {
  try {
    console.log('=== BILLING LIST REQUEST START ===');
    const { page = 1, limit = 10, search = '', dateFrom = '', dateTo = '' } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    console.log('Request parameters:', {
      page: pageNum,
      limit: limitNum,
      search,
      dateFrom,
      dateTo
    });

    // Build where clause for date filtering
    const dateWhere = {};
    if (dateFrom) {
      const startDate = new Date(dateFrom);
      startDate.setHours(0, 0, 0, 0);
      dateWhere[Op.gte] = startDate;
      console.log('Date from filter:', startDate);
    }
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      dateWhere[Op.lte] = endDate;
      console.log('Date to filter:', endDate);
    }

    const hasDateFilter = Object.keys(dateWhere).length > 0;
    console.log('Has date filter:', hasDateFilter);
    console.log('Date where clause:', dateWhere);

    // Build billing where clause
    const billingWhere = hasDateFilter ? {
      createdAt: dateWhere
    } : {};

    // Query Applications (Motors) with billing
    // Note: required: true means only applications WITH billing will be returned
    const applicationIncludes = [
      {
        model: ApplicationBilling,
        as: 'billing',
        required: true, // Only return applications that have billing records
        ...(hasDateFilter ? { where: billingWhere } : {})
      },
      {
        model: ApplicationPersonalDetails,
        as: 'personalDetails',
        required: false
      },
      {
        model: ApplicationReferralInfo,
        as: 'referralInfo',
        required: false
      },
      {
        model: ApplicationMotorcycle,
        as: 'applicationMotorcycle',
        required: false,
        include: [
          {
            model: Motorcycle,
            as: 'motorcycle',
            required: false
          }
        ]
      }
    ];

    console.log('Querying Applications with billing...');
    console.log('Application where clause:', { is_archive: false });
    console.log('Application includes:', JSON.stringify(applicationIncludes.map(inc => ({
      model: inc.model?.name || 'Unknown',
      as: inc.as,
      required: inc.required,
      hasWhere: !!inc.where
    })), null, 2));

    const applications = await Application.findAll({
      where: {
        is_archive: false
      },
      include: applicationIncludes,
      order: [['createdAt', 'DESC']]
    });

    console.log('Applications query completed. Found:', applications.length);

    // Query Services
    const serviceWhere = {
      is_archive: false
    };

    if (hasDateFilter) {
      serviceWhere.createdAt = dateWhere;
    }

    console.log('Querying Services...');
    console.log('Service where clause:', serviceWhere);

    const services = await Service.findAll({
      where: serviceWhere,
      order: [['createdAt', 'DESC']]
    });

    console.log('Services query completed. Found:', services.length);

    // Log for debugging
    console.log('=== DATA PROCESSING START ===');
    console.log('Applications found:', applications.length);
    console.log('Services found:', services.length);
    
    // Check if applications have billing
    const appsWithBilling = applications.filter(app => app.billing);
    const appsWithoutBilling = applications.filter(app => !app.billing);
    console.log('Applications WITH billing:', appsWithBilling.length);
    console.log('Applications WITHOUT billing:', appsWithoutBilling.length);
    
    if (applications.length > 0) {
      const firstApp = applications[0];
      console.log('Sample application ID:', firstApp.id);
      console.log('Sample application has billing:', !!firstApp.billing);
      if (firstApp.billing) {
        console.log('Sample billing data:', {
          payment_method: firstApp.billing.payment_method,
          downpayment: firstApp.billing.downpayment,
          loan_amount: firstApp.billing.loan_amount,
          terms: firstApp.billing.terms,
          createdAt: firstApp.billing.createdAt
        });
      }
      console.log('Sample application has personalDetails:', !!firstApp.personalDetails);
      console.log('Sample application has referralInfo:', !!firstApp.referralInfo);
      console.log('Sample application has applicationMotorcycle:', !!firstApp.applicationMotorcycle);
      if (firstApp.applicationMotorcycle) {
        console.log('Sample application has motorcycle:', !!firstApp.applicationMotorcycle.motorcycle);
      }
    }
    if (services.length > 0) {
      const firstService = services[0];
      console.log('Sample service ID:', firstService.id);
      console.log('Sample service data:', {
        customer: firstService.customer,
        item: firstService.item,
        amount: firstService.amount,
        createdAt: firstService.createdAt,
        is_archive: firstService.is_archive
      });
    }

    // Format Applications data
    console.log('Formatting Applications data...');
    const applicationBillingData = applications
      .filter(app => {
        const hasBilling = !!app.billing;
        if (!hasBilling) {
          console.log(`Application ${app.id} skipped: no billing record`);
        }
        return hasBilling;
      }) // Only include applications with billing
      .map(app => {
        const billing = app.billing;
        const motorcycle = app.applicationMotorcycle?.motorcycle;
        const motorcycleName = motorcycle 
          ? `${motorcycle.brand || ''} ${motorcycle.model || ''}`.trim() 
          : 'Unknown Motorcycle';
        
        const applicantName = formatApplicantName(
          app.personalDetails,
          app.referralInfo
        );

        // Get payment method and amount
        const paymentMethod = billing.payment_method || 'cash';
        let amount = parseFloat(billing.downpayment) || 0;
        if (paymentMethod === 'cash' && !amount) {
          amount = parseFloat(billing.loan_amount) || 0;
        }

        // Get months from terms if installment
        let months = null;
        if (paymentMethod === 'installment' && billing.terms) {
          const termsMatch = billing.terms.match(/(\d+)/);
          if (termsMatch) {
            months = parseInt(termsMatch[1]);
          }
        }

        const billingDate = billing.createdAt || app.createdAt || new Date();

        const formattedItem = {
          id: `app-${app.id}`,
          name: applicantName || 'Unknown Customer',
          serviceMotorParts: motorcycleName || 'Unknown Motorcycle',
          type: 'motor',
          staffName: '-', // Staff not tracked in applications
          paymentType: paymentMethod,
          amount: amount || 0,
          months: months,
          date: billingDate ? new Date(billingDate).toISOString() : new Date().toISOString()
        };

        if (applications.indexOf(app) === 0) {
          console.log('Sample formatted application billing:', formattedItem);
        }

        return formattedItem;
      });

    // Format Services data
    console.log('Formatting Services data...');
    const serviceBillingData = services.map(service => {
      const formattedItem = {
        id: `service-${service.id}`,
        name: service.customer || 'Unknown Customer',
        serviceMotorParts: service.item || 'Service',
        type: 'service',
        staffName: '-', // Staff not tracked in services
        paymentType: 'cash', // Services are always cash
        amount: parseFloat(service.amount) || 0,
        months: null,
        date: service.createdAt ? new Date(service.createdAt).toISOString() : new Date().toISOString()
      };

      if (services.indexOf(service) === 0) {
        console.log('Sample formatted service billing:', formattedItem);
      }

      return formattedItem;
    });

    // Log formatted data counts
    console.log('=== FORMATTED DATA SUMMARY ===');
    console.log('Application billing records:', applicationBillingData.length);
    console.log('Service billing records:', serviceBillingData.length);

    // Combine and sort by date (newest first)
    console.log('Combining and sorting billing data...');
    let billingData = [...applicationBillingData, ...serviceBillingData];
    console.log('Combined billing data count (before sort):', billingData.length);
    
    billingData = billingData.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateB - dateA;
    });
    console.log('Sorted billing data count:', billingData.length);

    // Apply search filter
    if (search) {
      console.log('Applying search filter:', search);
      const searchLower = search.toLowerCase();
      const beforeSearch = billingData.length;
      billingData = billingData.filter(item => 
        item.name.toLowerCase().includes(searchLower) ||
        item.serviceMotorParts.toLowerCase().includes(searchLower) ||
        (item.staffName && item.staffName.toLowerCase().includes(searchLower))
      );
      console.log(`Search filter: ${beforeSearch} -> ${billingData.length} records`);
    } else {
      console.log('No search filter applied');
    }

    // Calculate pagination
    console.log('=== PAGINATION ===');
    const total = billingData.length;
    console.log('Total billing records:', total);
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;
    console.log(`Pagination: page ${pageNum}, limit ${limitNum}, start ${startIndex}, end ${endIndex}`);
    
    const paginatedData = billingData.slice(startIndex, endIndex);
    console.log('Paginated data count:', paginatedData.length);

    // Log final response for debugging
    console.log('=== FINAL RESPONSE ===');
    if (paginatedData.length > 0) {
      console.log('Sample billing record:', JSON.stringify(paginatedData[0], null, 2));
    } else {
      console.log('WARNING: No billing records to return!');
      console.log('This could be because:');
      console.log('1. No Applications with billing records found');
      console.log('2. No Services found');
      console.log('3. All records are filtered out by date/search filters');
      console.log('4. All records are archived (is_archive: true)');
    }

    const response = {
      success: true,
      data: {
        items: paginatedData,
        total: total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    };

    console.log('Response summary:', {
      success: response.success,
      itemsCount: response.data.items.length,
      total: response.data.total,
      page: response.data.page,
      totalPages: response.data.totalPages
    });
    console.log('=== BILLING LIST REQUEST END ===\n');

    return res.json(response);
  } catch (error) {
    console.error('=== ERROR IN BILLING LIST REQUEST ===');
    console.error('Error fetching billing list:', error);
    console.error('Error stack:', error.stack);
    console.error('=== ERROR END ===\n');
    res.status(500).json({
      success: false,
      message: 'Error fetching billing list',
      error: error.message
    });
  }
};

