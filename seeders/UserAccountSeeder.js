'use strict';

const bcrypt = require('bcrypt');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Hash passwords
    const adminPassword = await bcrypt.hash('admin.lugas', 10);
    const staffPassword = await bcrypt.hash('staff.bayucot', 10);

    // Insert admin user
    await queryInterface.bulkInsert('Users', [
      {
        name: 'Glenn Lugas',
        username: 'glenn.lugas',
        email: null,
        role: 'admin',
        status: 'active',
        password: adminPassword,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      // Insert staff user
      {
        name: 'Kent Bayucot',
        username: 'kent.bayucot',
        email: null,
        role: 'staff',
        status: 'active',
        password: staffPassword,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    // Remove seeded users
    await queryInterface.bulkDelete('Users', {
      username: {
        [Sequelize.Op.in]: ['glenn.lugas', 'kent.bayucot']
      }
    }, {});
  }
};

