'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Motorcycle extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  Motorcycle.init({
    brand: DataTypes.STRING,
    model: DataTypes.STRING,
    type: DataTypes.STRING,
    price: DataTypes.DECIMAL,
    stock: DataTypes.INTEGER,
    sold: DataTypes.INTEGER,
    image: DataTypes.STRING,
    color: DataTypes.STRING,
    chasis_num: DataTypes.STRING,
    plate_num: DataTypes.STRING,
    motorcycle_status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'brandnew',
      validate: {
        isIn: [['brandnew', 'secondhand']]
      }
    }
  }, {
    sequelize,
    modelName: 'Motorcycle',
  });
  return Motorcycle;
};