'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Services', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      customer: {
        type: Sequelize.STRING
      },
      contact_no: {
        type: Sequelize.STRING
      },
      address: {
        type: Sequelize.STRING
      },
      brand: {
        type: Sequelize.STRING
      },
      type: {
        type: Sequelize.STRING
      },
      model: {
        type: Sequelize.STRING
      },
      part_repaired: {
        type: Sequelize.STRING
      },
      item: {
        type: Sequelize.STRING
      },
      status: {
        type: Sequelize.STRING
      },
      service_fee: {
        type: Sequelize.DECIMAL(10, 2)
      },
      amount: {
        type: Sequelize.DECIMAL(10, 2)
      },
      service_type: {
        type: Sequelize.ENUM('repair', 'restoration', 'maintenance'),
        allowNull: true,
        defaultValue: 'repair'
      },
      is_archive: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Services');
  }
};

