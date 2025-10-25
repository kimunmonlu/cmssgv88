const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const { DOOR_ENUM, RESULT_TEXT_ENUM, RESULT_FACE_ENUM } = require("@Utils/contanst/game/xocdia");

class GameXocdiaSessionModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_sessions";
       static IS_NEW = {
              TRUE: true,
              FALSE: false,
       };
       static COMPLETED_ENUM = {
              TRUE: true,
              FALSE: false,
       };
       static IS_SESSION_END = {
              TRUE: true,
              FALSE: false,
       };
           static IS_CANCELLED = {
              TRUE: true,
              FALSE: false,
       };
       static RESULT_TEXT_ENUM = RESULT_TEXT_ENUM;
       static RESULT_FACE_ENUM = RESULT_FACE_ENUM;
       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       session: { type: DataTypes.INTEGER, allowNull: false },
       result: {
              type: DataTypes.TEXT,
              get: function () {
                     const value = this.getDataValue("result");
                     if (!value) return null;
                     try {
                            return JSON.parse(value);
                     } catch (e) {
                            return null;
                     }
              },
              set: function (value) {
                     return this.setDataValue("result", JSON.stringify(value));
              },
              allowNull: false,
       },
       result_text: {
              type: DataTypes.ENUM({
                     values: Object.values(GameXocdiaSessionModel.RESULT_TEXT_ENUM),
              }),
              allowNull: false,
       },
       result_face: {
              type: DataTypes.ENUM({
                     values: Object.values(GameXocdiaSessionModel.RESULT_FACE_ENUM),
              }),
              allowNull: false,
       },
       is_new: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaSessionModel.IS_NEW.FALSE,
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

       total_contractor_bet: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       }, // tổng đặt các con vị
       total_contractor_win: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       }, // tổng thắng nhà thầu vị
       total_contractor_lose: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       }, // tổng thua nhà thầu vị

       total_dealer_tip: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       is_session_end: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaSessionModel.IS_SESSION_END.FALSE,
       },
       completed: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaSessionModel.COMPLETED_ENUM.FALSE,
       },
       is_cancelled: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaSessionModel.IS_CANCELLED.FALSE,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameXocdiaSessionModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["session"] }],
       tableName: GameXocdiaSessionModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaSessionModel.scopes,
       sequelize,
});

module.exports = {
       GameXocdiaSessionModel,
};
