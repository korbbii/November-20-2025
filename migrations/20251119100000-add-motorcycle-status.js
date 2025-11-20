'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Motorcycles', 'motorcycle_status', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'brandnew'
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Motorcycles', 'motorcycle_status');
  }
};

