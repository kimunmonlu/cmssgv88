const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AgentProfitModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "agent_profits";

       static GAME_TYPE_ENUM = {
              SYSTEM: "game_system",
              API: "game_api",
              LOTTERY: "game_lottery",
              SPORT: "game_sport",
       };

       static GAME_NAME_ENUM = {
              XOCDIA: "xocdia",
              SICBO: "sicbo",
              API: "api",
       };

       static PROFIT_BY_ENUM = {
              XOCDIA_WIN: "xocdia_win",
              XOCDIA_CONTRACTOR_WIN: "xocdia_contractor_win",
              SICBO_WIN: "sicbo_win",
              SICBO_CONTRACTOR_WIN: "sicbo_contractor_win",
              API_WIN: "api_win",
              API_LOSE: "api_lose",
       };
       static scopes = {};
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       uid: {
              type: DataTypes.INTEGER,
              allowNull: false,
              comment:
              "UID của đại lý",
       },
       user_id: {
              type: DataTypes.INTEGER,
              allowNull: false,
              comment:
              "UID của người chơi",
       },
       game_type: {
              type: DataTypes.ENUM(Object.values(AgentProfitModel.GAME_TYPE_ENUM)),
              allowNull: false,
              comment:
              "Loại trò chơi",
       },
       game_name: {
              type: DataTypes.ENUM(Object.values(AgentProfitModel.GAME_NAME_ENUM)),
              allowNull: false,
              comment:
              "Tên trò chơi",
       },
       profit_by: {
              type: DataTypes.ENUM(Object.values(AgentProfitModel.PROFIT_BY_ENUM)),
              allowNull: false,
              comment:
              "Loại lợi nhuận",
       },
       bet_order_id: {
              type: DataTypes.INTEGER,
              allowNull: false,
              comment: "Mã cược của người chơi",
       },
       percent_profit: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment: "Phần trăm lợi nhuận của đại lý ăn trên mã cược người chơi",
       },
       amount: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment: "Số tiền lợi nhuận của đại lý ăn trên mã cược người chơi",
       },
       createdAt: {
              type: DataTypes.DATE,
       },
       updatedAt: {
              type: DataTypes.DATE,
       },
       deletedAt: {
              type: DataTypes.DATE,
       },
};

AgentProfitModel.init(Entity, {
       paranoid: true,
       indexes: [
              { fields: ["uid"] },
              { fields: ["user_id"] },
              { fields: ["game_type"] },
              { fields: ["bet_order_id"] },
              { fields: ["game_name"] },
              { fields: ["profit_by"] },
       ],
       tableName: AgentProfitModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AgentProfitModel.scopes,
       sequelize,
});

module.exports = {
       AgentProfitModel,
       AgentProfitEnties: Entity,
};
