const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const PAYMENT_CONSTANT = require("@Utils/contanst/payment");

class AppPaymentManualBankListModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_payment_manual_bank_lists";
       static GATE_NAME_ENUM = PAYMENT_CONSTANT.GATE_NAME_ENUM; // bank, vnpay, ...
       static STATUS_ENUM = PAYMENT_CONSTANT.BANK_STATUS_ENUM; // active, inactive, ...
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       gate_name: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentManualBankListModel.GATE_NAME_ENUM),
              }),
              allowNull: false,
       },
       bank_name: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       bank_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       bank_logo: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       account_number: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       account_name: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       qr_code: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentManualBankListModel.STATUS_ENUM),
              }),
              allowNull: false,
              defaultValue: AppPaymentManualBankListModel.STATUS_ENUM.ACTIVE,
       },
};

AppPaymentManualBankListModel.init(Entity, {
       paranoid: true,
       indexes: [],
       tableName: AppPaymentManualBankListModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppPaymentManualBankListModel,
};
