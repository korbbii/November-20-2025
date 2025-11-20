'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Service extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      // No foreign key associations needed
    }
  }
  Service.init({
    customer: DataTypes.STRING,
    contact_no: DataTypes.STRING,
    address: DataTypes.STRING,
    brand: DataTypes.STRING,
    type: DataTypes.STRING,
    model: DataTypes.STRING,
    part_repaired: DataTypes.STRING,
    item: DataTypes.STRING,
    status: DataTypes.STRING,
    service_fee: DataTypes.DECIMAL(10, 2),
    amount: DataTypes.DECIMAL(10, 2),
    service_type: {
      type: DataTypes.ENUM('repair', 'restoration', 'maintenance'),
      allowNull: true,
      defaultValue: 'repair'
    },
    is_archive: DataTypes.BOOLEAN
  }, {
    sequelize,
    modelName: 'Service',
    tableName: 'Services'
  });
  return Service;
};

