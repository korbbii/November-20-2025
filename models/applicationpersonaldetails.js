'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationPersonalDetails extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationPersonalDetails.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationPersonalDetails.init({
    applicationId: DataTypes.INTEGER,
    firstName: DataTypes.STRING,
    middleName: DataTypes.STRING,
    lastName: DataTypes.STRING,
    nickname: DataTypes.STRING,
    gender: DataTypes.STRING,
    nationality: DataTypes.STRING,
    age: DataTypes.INTEGER,
    birthdate: DataTypes.DATE,
    tin: DataTypes.STRING,
    maritalStatus: DataTypes.STRING,
    birthplace: DataTypes.STRING,
    sssGsis: DataTypes.STRING,
    children: DataTypes.STRING,
    education: DataTypes.STRING,
    motherFirstName: DataTypes.STRING,
    motherMiddleName: DataTypes.STRING,
    motherLastName: DataTypes.STRING,
    dependents: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'ApplicationPersonalDetails',
    tableName: 'application_personal_details',
  });
  return ApplicationPersonalDetails;
};