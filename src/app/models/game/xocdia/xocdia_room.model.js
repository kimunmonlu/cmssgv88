const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
// const DealerStructor = require("@Models/dealer/user/user.model");

class GameXocdiaRoom extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_room";

       static STATUS_ENUM = {
              ACTIVE: "active",
              PENDING: "pending",
              BLOCKED: "blocked",
       };
       static ROOM_TYPE_ENUM = {
              PUBLIC: "public",
              PRIVATE: "private",
       };
       static IS_DESTROY = {
              TRUE: true,
              FALSE: false,
       };

       static scopes = {
              // withDealerInfo() {
              //     return {
              //         include: [
              //             {
              //                 model: DealerStructor.DealerUserModel,
              //                 as: "dealer_info"
              //             }
              //         ]
              //     }
              // },
       };
}

const StructorEntity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       room_type: {
              type: DataTypes.ENUM({
                     values: Object.values(GameXocdiaRoom.ROOM_TYPE_ENUM),
              }),
              allowNull: false,
       },
       room_name: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       room_description: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       room_password: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       room_setting: {
              type: DataTypes.TEXT,
              get: function () {
                     const value = this.getDataValue("room_setting");
                     return value ? JSON.parse(value) : {};
              },
              set: function (value) {
                     this.setDataValue("room_setting", value ? JSON.stringify(value) : JSON.stringify({}));
              },
              defaultValue: JSON.stringify({}),
              allowNull: false,
       },
       is_destroy: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaRoom.IS_DESTROY.FALSE,
       },
       created_at: {
              type: DataTypes.DATE,
       },
       expire_at: {
              type: DataTypes.DATE,
       },
       is_expired: {
              type: DataTypes.BOOLEAN,
              defaultValue: false,
       },
       is_locked: {
              type: DataTypes.BOOLEAN,
              defaultValue: false,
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

GameXocdiaRoom.init(StructorEntity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["room_code"],
              },
       ],
       tableName: GameXocdiaRoom.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaRoom.scopes,
       sequelize,
});

module.exports = {
       GameXocdiaRoomEnties: StructorEntity,
       GameXocdiaRoom: GameXocdiaRoom,
};
