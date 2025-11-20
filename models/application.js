'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Application extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Application.hasOne(models.ApplicationReferralInfo, {
        foreignKey: 'applicationId',
        as: 'referralInfo'
      });
      Application.hasOne(models.ApplicationBilling, {
        foreignKey: 'applicationId',
        as: 'billing'
      });
      Application.hasOne(models.ApplicationMotorcycle, {
        foreignKey: 'applicationId',
        as: 'applicationMotorcycle'
      });
      Application.hasOne(models.ApplicationPersonalDetails, {
        foreignKey: 'applicationId',
        as: 'personalDetails'
      });
      Application.hasOne(models.ApplicationAddressDetails, {
        foreignKey: 'applicationId',
        as: 'addressDetails'
      });
      Application.hasOne(models.ApplicationBeneficialOwnerDetails, {
        foreignKey: 'applicationId',
        as: 'beneficialOwnerDetails'
      });
      Application.hasOne(models.ApplicationBusinessEmploymentDetails, {
        foreignKey: 'applicationId',
        as: 'businessEmploymentDetails'
      });
      Application.hasOne(models.ApplicationSpouseDetails, {
        foreignKey: 'applicationId',
        as: 'spouseDetails'
      });
      Application.hasOne(models.ApplicationMonthlyIncomeComputation, {
        foreignKey: 'applicationId',
        as: 'monthlyIncome'
      });
      Application.hasOne(models.ApplicationPersonalReferences, {
        foreignKey: 'applicationId',
        as: 'personalReferences'
      });
    }
  }
  Application.init({
    is_archive: DataTypes.BOOLEAN
  }, {
    sequelize,
    modelName: 'Application',
  });
  return Application;
};