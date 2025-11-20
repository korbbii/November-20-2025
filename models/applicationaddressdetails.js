'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationAddressDetails extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationAddressDetails.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationAddressDetails.init({
    applicationId: DataTypes.INTEGER,
    presentStreet: DataTypes.STRING,
    presentBrgy: DataTypes.STRING,
    presentCity: DataTypes.STRING,
    presentProvince: DataTypes.STRING,
    presentZipCode: DataTypes.STRING,
    residenceOwnership: DataTypes.STRING,
    residenceOthersSpecify: DataTypes.STRING,
    homeTelNo: DataTypes.STRING,
    homeFaxNo: DataTypes.STRING,
    lengthOfStayYears: DataTypes.INTEGER,
    lengthOfStayMonths: DataTypes.INTEGER,
    mobilePhone: DataTypes.STRING,
    mobilePhoneType: DataTypes.STRING,
    emailAddress: DataTypes.STRING,
    permanentStreet: DataTypes.STRING,
    permanentBrgy: DataTypes.STRING,
    permanentCity: DataTypes.STRING,
    permanentProvince: DataTypes.STRING,
    permanentZipCode: DataTypes.STRING,
    previousStreet: DataTypes.STRING,
    previousBrgy: DataTypes.STRING,
    previousCity: DataTypes.STRING,
    previousProvince: DataTypes.STRING,
    previousZipCode: DataTypes.STRING,
    facebook: DataTypes.STRING,
    instagram: DataTypes.STRING,
    socialMediaOthers: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'ApplicationAddressDetails',
    tableName: 'application_address_details',
  });
  return ApplicationAddressDetails;
};