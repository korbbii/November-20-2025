'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationMotorcycle extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      ApplicationMotorcycle.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
      ApplicationMotorcycle.belongsTo(models.Motorcycle, {
        foreignKey: 'motorcycleId',
        as: 'motorcycle'
      });
    }
  }
  ApplicationMotorcycle.init({
    applicationId: DataTypes.INTEGER,
    motorcycleId: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'ApplicationMotorcycle',
    tableName: 'application_motorcycles',
  });
  return ApplicationMotorcycle;
};

