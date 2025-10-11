const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameSicboConstant = require("@Utils/contanst/game/sicbo");

class GameSicboRatioConfigModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_sicbo_ratio_configs";
       static scopes = {};

       static BET_DOOR_ENUM = GameSicboConstant.DOOR_ENUM;
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       session: { type: DataTypes.INTEGER, allowNull: false },

       fee: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       // ===== Các cửa đặt cược ===== //
       ...Object.fromEntries(
              Object.entries(GameSicboRatioConfigModel.BET_DOOR_ENUM).map(([key, door]) => [
                     door,
                     {
                            type: DataTypes.TEXT,
                            get: function () {
                                   return JSON.parse(this.getDataValue(door));
                            },
                            set: function (value) {
                                   return this.setDataValue(door, JSON.stringify(value));
                            },
                            allowNull: false,
                     }
              ])
       ),

       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameSicboRatioConfigModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["session"] }],
       tableName: GameSicboRatioConfigModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameSicboRatioConfigModel.scopes,
       sequelize,
});

module.exports = {
       GameSicboRatioConfigModel,
       GameSicboRatioConfigEntity: StructorEntity,
};
