'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationBusinessEmploymentDetails extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationBusinessEmploymentDetails.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationBusinessEmploymentDetails.init({
    applicationId: DataTypes.INTEGER,
    employerName: DataTypes.STRING,
    natureBusiness: DataTypes.STRING,
    yearsBusiness: DataTypes.DECIMAL,
    employerStreet: DataTypes.STRING,
    employerBrgy: DataTypes.STRING,
    employerCity: DataTypes.STRING,
    employerZip: DataTypes.STRING,
    businessRegistered: DataTypes.STRING,
    employmentStatus: DataTypes.STRING,
    employmentOthersSpecify: DataTypes.STRING,
    employmentEmail: DataTypes.STRING,
    natureWork: DataTypes.STRING,
    employmentTelFax: DataTypes.STRING,
    rankPosition: DataTypes.STRING,
    previousEmployerName: DataTypes.STRING,
    previousEmployerTel: DataTypes.STRING,
    previousServiceYears: DataTypes.INTEGER,
    previousServiceMonths: DataTypes.INTEGER,
    previousEmployerStreet: DataTypes.STRING,
    previousEmployerBrgy: DataTypes.STRING,
    previousEmployerCity: DataTypes.STRING,
    previousEmployerZip: DataTypes.STRING,
    previousRankPosition: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'ApplicationBusinessEmploymentDetails',
    tableName: 'application_business_employment_details',
  });
  return ApplicationBusinessEmploymentDetails;
};