const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const PAYMENT_CONSTANT = require("@Utils/contanst/payment");

class AppPaymentConfigModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_payment_configs";
       static GATE_NAME_ENUM = PAYMENT_CONSTANT.GATE_NAME_ENUM; // bank, vnpay, ...
       static GATE_TYPE_ENUM = PAYMENT_CONSTANT.GATE_TYPE_ENUM; // auto, manual, ...
       static GATE_STATUS_ENUM = PAYMENT_CONSTANT.GATE_STATUS_ENUM; // active, inactive, ...
       static TRANSACTION_TYPE_ENUM = PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM; // deposit, withdraw, ...
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       gate_name: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentConfigModel.GATE_NAME_ENUM),
              }),
              allowNull: false,
       },
       gate_type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentConfigModel.GATE_TYPE_ENUM),
              }),
              allowNull: false,
       },
       transaction_type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentConfigModel.TRANSACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentConfigModel.GATE_STATUS_ENUM),
              }),
              allowNull: false,
              defaultValue: AppPaymentConfigModel.GATE_STATUS_ENUM.ACTIVE,
       },
       config: {
              type: DataTypes.TEXT,
              get: function () {
                     const value = this.getDataValue("config");
                     return value ? JSON.parse(value) : {};
              },
              set: function (value) {
                     this.setDataValue("config", value ? JSON.stringify(value) : JSON.stringify({}));
              },
              defaultValue: JSON.stringify({}),
              allowNull: false,
       },
};

AppPaymentConfigModel.init(Entity, {
       paranoid: true,
       indexes: [],
       tableName: AppPaymentConfigModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppPaymentConfigModel,
};
