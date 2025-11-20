'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ApplicationSpouseDetails extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      ApplicationSpouseDetails.belongsTo(models.Application, {
        foreignKey: 'applicationId',
        as: 'application'
      });
    }
  }
  ApplicationSpouseDetails.init({
    applicationId: DataTypes.INTEGER,
    spouseFirstName: DataTypes.STRING,
    spouseMiddleName: DataTypes.STRING,
    spouseLastName: DataTypes.STRING,
    spouseNickname: DataTypes.STRING,
    spouseMobile: DataTypes.STRING,
    spouseNationality: DataTypes.STRING,
    spouseAcrNo: DataTypes.STRING,
    spouseAge: DataTypes.INTEGER,
    spouseBirthdate: DataTypes.DATE,
    spouseBirthplace: DataTypes.STRING,
    spouseStreet: DataTypes.STRING,
    spouseBrgy: DataTypes.STRING,
    spouseCity: DataTypes.STRING,
    spouseZip: DataTypes.STRING,
    spouseTel: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'ApplicationSpouseDetails',
    tableName: 'application_spouse_details',
  });
  return ApplicationSpouseDetails;
};