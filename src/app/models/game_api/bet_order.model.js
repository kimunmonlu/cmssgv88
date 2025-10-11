const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameApiContanst = require("@Utils/contanst/game_api");

class GameApiBetOrderModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_api_bet_orders";

       static ACTION_ENUM = GameApiContanst.BET_ACTION_ENUM;
       static CURRENCY_ENUM = GameApiContanst.CURRENCY_ENUM;
       static CURRENCY_RATE = GameApiContanst.CURRENCY_RATE;
       static STATUS_ENUM = GameApiContanst.STATUS_ENUM;
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: false },
       operator_code: { type: DataTypes.STRING, allowNull: false },
       product_type: { type: DataTypes.STRING, allowNull: false },
       game_type: { type: DataTypes.STRING, allowNull: false },
       game_code: { type: DataTypes.STRING, allowNull: false },
       currency: {
              type: DataTypes.ENUM({
                     values: Object.values(GameApiBetOrderModel.CURRENCY_ENUM),
              }),
              allowNull: false,
       },
       amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       bet_amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       valid_bet_amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       prize_amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       tip_amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 },
       action: {
              type: DataTypes.ENUM({
                     values: Object.values(GameApiBetOrderModel.ACTION_ENUM),
              }),
              allowNull: false,
       },
       wager_code: { type: DataTypes.STRING, allowNull: false },
       wager_status: { type: DataTypes.STRING, allowNull: false },
       payload: {
              type: DataTypes.TEXT,
              get: function () {
                     const value = this.getDataValue("payload");
                     return value ? JSON.parse(value) : {};
              },
              set: function (value) {
                     this.setDataValue("payload", value ? JSON.stringify(value) : JSON.stringify({}));
              },
              defaultValue: JSON.stringify({}),
              allowNull: false,
       },
       settled_at: { type: DataTypes.STRING, allowNull: true },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameApiBetOrderModel.init(defineParams, {
       paranoid: true,
       indexes: [
              { unique: true, fields: ["wager_code"] },
              { fields: ["uid"] },
              { fields: ["username"] },
              { fields: ["product_type"] },
              { fields: ["game_type"] },
              { fields: ["game_code"] },
              { fields: ["currency"] },
              { fields: ["action"] },
              { fields: ["wager_status"] },
       ],
       tableName: GameApiBetOrderModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       GameApiBetOrderModel,
};
