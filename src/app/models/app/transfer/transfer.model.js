const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const PaymentConstant = require("@Utils/contanst/payment");

class AppUserTransferModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_user_transfers";
       static STATUS_ENUM = PaymentConstant.TRANSACTION_STATUS_ENUM;
       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       uid: { type: DataTypes.INTEGER, allowNull: false }, // uid của đối tác
       username: { type: DataTypes.STRING, allowNull: false }, // tên đối tác
       nickname: { type: DataTypes.STRING, allowNull: false, defaultValue: "" }, // tên đối tác
       receiver_uid: { type: DataTypes.INTEGER, allowNull: false }, // uid của đối tác
       receiver_username: { type: DataTypes.STRING, allowNull: false }, // tên đối tác
       receiver_nickname: {
              type: DataTypes.STRING,
              allowNull: false,
              defaultValue: "",
       }, // tên đối tác
       amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số tiền của giao động
       user_before_balance: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số dư trước giao dịch
       user_after_balance: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số dư sau giao dịch
       receiver_before_balance: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
       }, // số dư trước giao dịch
       receiver_after_balance: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
       }, // số dư sau giao dịch
       content: { type: DataTypes.STRING(500), allowNull: true }, // nội dung giao dịch
       status: {
              type: DataTypes.ENUM(Object.values(AppUserTransferModel.STATUS_ENUM)),
              allowNull: false,
              defaultValue: AppUserTransferModel.STATUS_ENUM.PENDING,
       },
       note: {
              // ghi chú thêm
              type: DataTypes.STRING(500),
              allowNull: true,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

AppUserTransferModel.init(StructorEntity, {
       paranoid: true,
       indexes: [
              { fields: ["uid"] },
              { fields: ["username"] },
              { fields: ["receiver_uid"] },
              { fields: ["receiver_username"] },
              { fields: ["content"] },
              { fields: ["amount"] },
              { fields: ["note"] },
       ],
       tableName: AppUserTransferModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AppUserTransferModel.scopes,
       sequelize,
});

module.exports = {
       AppUserTransferModel: AppUserTransferModel,
};
