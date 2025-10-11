const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { Model, DataTypes } = require("sequelize");
const PAYMENT_CONSTANT = require("@Utils/contanst/payment");

class AppPaymentTransactionModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_payment_transactions";
       static GATE_NAME_ENUM = PAYMENT_CONSTANT.GATE_NAME_ENUM; // bank, vnpay, ...
       static GATE_TYPE_ENUM = PAYMENT_CONSTANT.GATE_TYPE_ENUM; // auto, manual, ...
       static TRANSACTION_TYPE_ENUM = PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM; // deposit, withdraw, ...
       static TRANSACTION_STATUS_ENUM = PAYMENT_CONSTANT.TRANSACTION_STATUS_ENUM; // success, pending, processing, error, timeout

       // is first transaction
       static IS_FIRST = {
              TRUE: true,
              FALSE: false,
       };

       // scopes
       static scopes = {};
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: false },
       gate_name: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentTransactionModel.GATE_NAME_ENUM),
              }),
              allowNull: false,
       },
       gate_type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentTransactionModel.GATE_TYPE_ENUM),
              }),
              allowNull: false,
       },
       transaction_id: { type: DataTypes.STRING, allowNull: false },
       transaction_type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       transaction_data: {
              type: DataTypes.TEXT,
              get: function () {
                     const value = this.getDataValue("transaction_data");
                     return value ? JSON.parse(value) : {};
              },
              set: function (value) {
                     this.setDataValue("transaction_data", value ? JSON.stringify(value) : JSON.stringify({}));
              },
              defaultValue: JSON.stringify({}),
              allowNull: false,
       },
       regAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số tiền yêu cầu của người chơi gửi lên
       actAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số tiền thực nhận của giao dịch
       recAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số tiền thực nhận về tài khoản đã trừ phí
       feePercent: { type: DataTypes.DECIMAL(19, 2), allowNull: false }, // phần trăm phí
       feeAmount: { type: DataTypes.DECIMAL(19, 2), allowNull: false }, // số tiền phí
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM),
              }),
              allowNull: false,
       },
       is_first: {
              type: DataTypes.BOOLEAN,
              defaultValue: AppPaymentTransactionModel.IS_FIRST.FALSE,
       },
       bank_code: { type: DataTypes.STRING, allowNull: true },
       bank_account_number: { type: DataTypes.STRING, allowNull: true },
       bank_account_name: { type: DataTypes.STRING, allowNull: true },
       transaction_info: {
              type: DataTypes.TEXT,
              allowNull: true,
       },
       transaction_callback: {
              type: DataTypes.TEXT,
              allowNull: true,
       },
};

AppPaymentTransactionModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["transaction_id"],
              },
              {
                     fields: ["uid"],
              },
              {
                     fields: ["username"],
              },
       ],
       tableName: AppPaymentTransactionModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppPaymentTransactionModel,
};
