const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameXocdiaChatModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_chat";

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
              defaultValue: GameXocdiaChatModel.IS_BOT.FALSE,
              defaultValue: false,
       },
       type: {
              type: DataTypes.ENUM(Object.values(GameXocdiaChatModel.TYPE_ENUM)),
              defaultValue: GameXocdiaChatModel.TYPE_ENUM.TEXT,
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
              defaultValue: GameXocdiaChatModel.IS_SESSION_END.FALSE,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameXocdiaChatModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }],
       tableName: GameXocdiaChatModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaChatModel.scopes,
       sequelize,
});

module.exports = {
       GameXocdiaChatModel,
};
