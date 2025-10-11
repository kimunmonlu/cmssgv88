const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppPaymentUserFinanceModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_payment_user_finance";
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       uid: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       user_id: {
              type: DataTypes.INTEGER,
              allowNull: true,
       },
       name: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       username: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       language_code: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       phone_number: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       createdAt: {
              type: DataTypes.DATE,
       },
       updatedAt: {
              type: DataTypes.DATE,
       },
       deletedAt: {
              type: DataTypes.DATE,
       },
};

AppPaymentUserFinanceModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["username"],
              },
              {
                     unique: true,
                     fields: ["user_id"],
              },
              {
                     unique: true,
                     fields: ["phone_number"],
              },
       ],
       tableName: AppPaymentUserFinanceModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppPaymentUserFinanceModel,
};
