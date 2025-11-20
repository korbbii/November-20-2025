'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationBeneficialOwnerDetails extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationBeneficialOwnerDetails.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationBeneficialOwnerDetails.init({
    applicationId: DataTypes.INTEGER,
    branchUnit: DataTypes.STRING,
    accountName: DataTypes.STRING,
    accountNo: DataTypes.STRING,
    cifNo: DataTypes.STRING,
    beneficiaryName: DataTypes.STRING,
    beneficiaryAddress: DataTypes.STRING,
    beneficiaryBirth: DataTypes.DATE,
    beneficiaryBirthplace: DataTypes.STRING,
    beneficiaryContact: DataTypes.STRING,
    beneficiaryNationality: DataTypes.STRING,
    beneficiaryOwnership: DataTypes.DECIMAL
  }, {
    sequelize,
    modelName: 'ApplicationBeneficialOwnerDetails',
    tableName: 'application_beneficial_owner_details',
  });
  return ApplicationBeneficialOwnerDetails;
};