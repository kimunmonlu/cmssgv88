const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameSicboUserModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_sicbo_users";
       static IS_BOT = {
              TRUE: true,
              FALSE: false,
       };
       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       uid: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: false },
       is_bot: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameSicboUserModel.IS_BOT.FALSE,
       },
       total_bet: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_win: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_win_log: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_lose: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_refurn: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_dealer_tip: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameSicboUserModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ unique: true, fields: ["uid"] }, { fields: ["username"] }, { fields: ["is_bot"] }],
       tableName: GameSicboUserModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameSicboUserModel.scopes,
       sequelize,
});

module.exports = {
       GameSicboUserModel,
       GameSicboUserEntity: StructorEntity,
};
