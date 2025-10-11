const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameSicboConstant = require("@Utils/contanst/game/sicbo");

class GameSicboBetOrderModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_sicbo_bet_orders";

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

       static BET_DOOR_ENUM = GameSicboConstant.DOOR_ENUM;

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
              defaultValue: GameSicboBetOrderModel.IS_BOT.FALSE,
              defaultValue: false,
       },
       session: { type: DataTypes.INTEGER, allowNull: false },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: true },
       bet_door: { type: DataTypes.STRING, allowNull: false },

       // ===== Các cửa đặt cược ===== //
       ...Object.fromEntries(
              Object.entries(GameSicboBetOrderModel.BET_DOOR_ENUM).map(([key, door]) => [
                     door,
                     {
                            type: DataTypes.DECIMAL(19, 2),
                            allowNull: false,
                            defaultValue: 0
                     }
              ])
       ),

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
              defaultValue: GameSicboBetOrderModel.IS_WIN_ENUM.FALSE,
       },
       paid: {
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: GameSicboBetOrderModel.PAID_ENUM.FALSE,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameSicboBetOrderModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["session"] }, { fields: ["uid"] }, { fields: ["username"] }],
       tableName: GameSicboBetOrderModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameSicboBetOrderModel.scopes,
       sequelize,
});

module.exports = {
       GameSicboBetOrderModel,
       GameSicboBetOrderEntity: StructorEntity,
};
