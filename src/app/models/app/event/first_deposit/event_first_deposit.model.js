const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");

class AppEventFirstDepositModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_event_first_deposits";

       // event status
       // admin có quyền tắt hay bật event này, tránh lạm dụng
       static EVENT_STATUS_ENUM = {
              ACTIVE: "active",
              INACTIVE: "inactive",
       };

       // scopes
       static scopes = {
              withTransactionInfo() {
                     return {
                            include: [
                                   {
                                          model: AppPaymentTransactionModel,
                                          as: "transactionInfo",
                                          // attributes: ["id", "transaction_id", "amount", "status", "createdAt"],
                                   },
                            ],
                     };
              },
       };
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: false },
       transaction_id: { type: DataTypes.STRING, allowNull: false },
       depositAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       rewardAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       bettingRoundRequired: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       targetAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       expiredTime: { type: DataTypes.DATE, allowNull: false },
       totalBettingAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       isReceiveReward: { type: DataTypes.BOOLEAN, defaultValue: false },
       isCanReceiveReward: { type: DataTypes.BOOLEAN, defaultValue: false },
       event_status: { type: DataTypes.ENUM({ values: Object.values(AppEventFirstDepositModel.EVENT_STATUS_ENUM) }), defaultValue: AppEventFirstDepositModel.EVENT_STATUS_ENUM.ACTIVE },
};

AppEventFirstDepositModel.init(Entity, {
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
       tableName: AppEventFirstDepositModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppEventFirstDepositModel,
};
