'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationBilling extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      ApplicationBilling.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationBilling.init({
    applicationId: DataTypes.INTEGER,
    payment_method: {
      type: DataTypes.ENUM('cash', 'installment'),
      allowNull: false
    },
    terms: DataTypes.STRING,
    start_date: DataTypes.DATE,
    end_date: DataTypes.DATE,
    loan_amount: DataTypes.DECIMAL(10, 2),
    downpayment: DataTypes.DECIMAL(10, 2)
  }, {
    sequelize,
    modelName: 'ApplicationBilling',
    tableName: 'application_billings',
  });
  return ApplicationBilling;
};

