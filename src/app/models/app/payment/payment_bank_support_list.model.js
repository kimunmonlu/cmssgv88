const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const PAYMENT_CONSTANT = require("@Utils/contanst/payment");

class AppPaymentBankSupportListModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_payment_bank_support_lists";
       static GATE_NAME_ENUM = PAYMENT_CONSTANT.GATE_NAME_ENUM; // bank, vnpay, ...
       static STATUS_ENUM = PAYMENT_CONSTANT.BANK_STATUS_ENUM; // active, inactive, ...
       static ALLOW_DEPOSIT_ENUM = PAYMENT_CONSTANT.BOOLEAN_ENUM; // true, false, ...
       static ALLOW_WITHDRAW_ENUM = PAYMENT_CONSTANT.BOOLEAN_ENUM; // true, false, ...
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       gate_name: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentBankSupportListModel.GATE_NAME_ENUM),
              }),
              allowNull: false,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentBankSupportListModel.STATUS_ENUM),
              }),
              allowNull: false,
              defaultValue: AppPaymentBankSupportListModel.STATUS_ENUM.ACTIVE,
       },
       allow_deposit: {
              type: DataTypes.BOOLEAN,
              defaultValue: AppPaymentBankSupportListModel.ALLOW_DEPOSIT_ENUM.TRUE,
       },
       allow_withdraw: {
              type: DataTypes.BOOLEAN,
              defaultValue: AppPaymentBankSupportListModel.ALLOW_WITHDRAW_ENUM.TRUE,
       },

       name: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       code_custom: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       bin: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       short_name: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       logo: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       swift_code: {
              type: DataTypes.STRING,
              allowNull: true,
       },
};

AppPaymentBankSupportListModel.init(Entity, {
       paranoid: true,
       indexes: [],
       tableName: AppPaymentBankSupportListModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppPaymentBankSupportListModel,
};
