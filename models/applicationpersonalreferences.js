'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationPersonalReferences extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationPersonalReferences.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationPersonalReferences.init({
    applicationId: DataTypes.INTEGER,
    referenceName: DataTypes.STRING,
    referenceStreet: DataTypes.STRING,
    referenceBrgy: DataTypes.STRING,
    referenceCity: DataTypes.STRING,
    referenceProvince: DataTypes.STRING,
    referenceZip: DataTypes.STRING,
    referenceContact: DataTypes.STRING,
    referenceRelationship: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'ApplicationPersonalReferences',
    tableName: 'application_personal_references',
  });
  return ApplicationPersonalReferences;
};