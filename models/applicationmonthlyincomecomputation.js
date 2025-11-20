'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationMonthlyIncomeComputation extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationMonthlyIncomeComputation.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationMonthlyIncomeComputation.init({
    applicationId: DataTypes.INTEGER,
    sourceOfFund: DataTypes.STRING,
    incomeOthersSpecify: DataTypes.STRING,
    salary: DataTypes.DECIMAL,
    businessIncome: DataTypes.DECIMAL,
    otherIncome: DataTypes.DECIMAL,
    grossIncome: DataTypes.DECIMAL
  }, {
    sequelize,
    modelName: 'ApplicationMonthlyIncomeComputation',
    tableName: 'application_monthly_income_computation',
  });
  return ApplicationMonthlyIncomeComputation;
};