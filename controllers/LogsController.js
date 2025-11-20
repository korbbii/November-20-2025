const { Op } = require('sequelize');
const { Log } = require('../models');

const normalizeRole = (role = '') => role.toLowerCase();

const mapLog = log => ({
  id: log.id,
  title: log.title,
  description: log.description,
  timestamp: log.createdAt,
  user: {
    name: log.userName,
    role: log.userRole
  },
  metadata: log.metadata || {}
});

const getLogs = async (req, res) => {
  try {
    const { startDate, endDate, role, search } = req.query;
    const where = {};

    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : new Date('1970-01-01');
      const end = endDate ? new Date(endDate) : new Date();
      end.setHours(23, 59, 59, 999);
      where.createdAt = {
        [Op.between]: [start, end]
      };
    }

    if (role) {
      where.userRole = normalizeRole(role);
    }

    if (search) {
      const keyword = `%${search.toLowerCase()}%`;
      where[Op.or] = [
        {
          description: {
            [Op.like]: keyword
          }
        },
        {
          userName: {
            [Op.like]: keyword
          }
        },
        {
          title: {
            [Op.like]: keyword
          }
        }
      ];
    }

    const logs = await Log.findAll({
      where,
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC']
      ]
    });

    res.json({
      success: true,
      data: logs.map(mapLog)
    });
  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch logs'
    });
  }
};

const getLogById = async (req, res) => {
  try {
    const { id } = req.params;
    const log = await Log.findByPk(id);

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Log entry not found'
      });
    }

    res.json({
      success: true,
      data: mapLog(log)
    });
  } catch (error) {
    console.error('Error fetching log:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch log details'
    });
  }
};

module.exports = {
  getLogs,
  getLogById
};

