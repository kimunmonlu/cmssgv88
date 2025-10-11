const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameXocdiaContractorBetOrderModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_contractor_bet_orders";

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
       room_code: { type: DataTypes.STRING, allowNull: false },
       is_bot: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaContractorBetOrderModel.IS_BOT.FALSE,
              defaultValue: false,
       },
       session: { type: DataTypes.INTEGER, allowNull: false },
       contractor_uid: { type: DataTypes.INTEGER, allowNull: false }, // uid contractor
       contractor_username: { type: DataTypes.STRING, allowNull: false }, // username contractor
       uid: { type: DataTypes.INTEGER, allowNull: false }, // uid người cược
       username: { type: DataTypes.STRING, allowNull: true }, // username người cược
       bet_order_id: { type: DataTypes.INTEGER, allowNull: false }, // id bản ghi cược
       bet_door: { type: DataTypes.STRING, allowNull: true }, // cửa đặt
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
       is_win: {
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: GameXocdiaContractorBetOrderModel.IS_WIN_ENUM.FALSE,
       },
       paid: {
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: GameXocdiaContractorBetOrderModel.PAID_ENUM.FALSE,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameXocdiaContractorBetOrderModel.init(StructorEntity, {
       paranoid: true,
       indexes: [
              { fields: ["room_code"] },
              { fields: ["session"] },
              { fields: ["contractor_uid"] },
              { fields: ["contractor_username"] },
              { fields: ["uid"] },
              { fields: ["username"] },
       ],
       tableName: GameXocdiaContractorBetOrderModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaContractorBetOrderModel.scopes,
       sequelize,
});

module.exports = {
       GameXocdiaContractorBetOrderModel,
};
