const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameXocdiaBetOrderModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_bet_orders";

       static IS_BOT = {
              TRUE: true,
              FALSE: false,
       };
       static PAID_ENUM = {
              TRUE: true,
              FALSE: false,
       };
       static IS_WIN_ENUM = {
              TRUE: true,
              FALSE: false,
       };
       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       is_bot: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaBetOrderModel.IS_BOT.FALSE,
              defaultValue: false,
       },
       session: { type: DataTypes.INTEGER, allowNull: false },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: true },
       bet_door: { type: DataTypes.STRING, allowNull: true },

       even: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       even_low: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       even_high: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       odd: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       odd_low: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       odd_high: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       red3: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       red4: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       white3: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       white4: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_bet: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_refurn: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_win: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_lose: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_fee: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_win_real: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       is_win: {
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: GameXocdiaBetOrderModel.IS_WIN_ENUM.FALSE,
       },
       paid: {
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: GameXocdiaBetOrderModel.PAID_ENUM.FALSE,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameXocdiaBetOrderModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["session"] }, { fields: ["uid"] }, { fields: ["username"] }],
       tableName: GameXocdiaBetOrderModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaBetOrderModel.scopes,
       sequelize,
});

module.exports = {
       GameXocdiaBetOrderModel,
};
