'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationReferralInfo extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationReferralInfo.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationReferralInfo.init({
    applicationId: DataTypes.INTEGER,
    name: DataTypes.STRING,
    dealer: DataTypes.STRING,
    dealerCode: DataTypes.STRING,
    dateTime: DataTypes.DATE,
    borrowerType: DataTypes.STRING,
    loanPurpose: DataTypes.STRING,
    loanType: DataTypes.STRING,
    loanAmount: DataTypes.DECIMAL,
    term: DataTypes.INTEGER,
    downpayment: DataTypes.DECIMAL
  }, {
    sequelize,
    modelName: 'ApplicationReferralInfo',
    tableName: 'application_referral_info',
  });
  return ApplicationReferralInfo;
};