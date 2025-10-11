const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameSicboChatModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_sicbo_chat";

       static IS_BOT = {
              TRUE: true,
              FALSE: false,
       };
       static TYPE_ENUM = {
              TEXT: "text",
              EMOJI: "emoji",
       };
       static IS_SESSION_END = {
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
              defaultValue: GameSicboChatModel.IS_BOT.FALSE,
              defaultValue: false,
       },
       type: {
              type: DataTypes.ENUM(Object.values(GameSicboChatModel.TYPE_ENUM)),
              defaultValue: GameSicboChatModel.TYPE_ENUM.TEXT,
              allowNull: false,
       },
       color_username: {
              type: DataTypes.STRING,
              allowNull: true,
              defaultValue: "#FFC200",
       },
       color_content: {
              type: DataTypes.STRING,
              allowNull: true,
              defaultValue: "#ffffff",
       },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: false },
       nickname: { type: DataTypes.STRING, allowNull: false, defaultValue: "" },
       content: { type: DataTypes.TEXT, allowNull: true },
       is_session_end: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameSicboChatModel.IS_SESSION_END.FALSE,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameSicboChatModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }],
       tableName: GameSicboChatModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameSicboChatModel.scopes,
       sequelize,
});

module.exports = {
       GameSicboChatModel,
       GameSicboChatEntity: StructorEntity,
};
