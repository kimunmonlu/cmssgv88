const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppUserInboxModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_user_inboxes";

       static TYPE_ENUM = {
              NOTIFY: "notify",
              MESSAGE: "message",
       };
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppUserInboxModel.TYPE_ENUM),
              }),
              allowNull: false,
       },
       admin_uid: { type: DataTypes.INTEGER, allowNull: true }, // uid của admin
       admin_username: { type: DataTypes.STRING, allowNull: true }, // tên admin
       from_uid: { type: DataTypes.INTEGER, allowNull: true },
       from_username: { type: DataTypes.STRING, allowNull: false },
       to_uid: { type: DataTypes.INTEGER, allowNull: true },
       to_username: { type: DataTypes.STRING, allowNull: false },
       title: { type: DataTypes.STRING, allowNull: false, defaultValue: "" },
       content: {
              type: DataTypes.TEXT,
              allowNull: false,
              defaultValue: "",
       },
       seen: { type: DataTypes.BOOLEAN, defaultValue: false },
       is_welcome: { type: DataTypes.BOOLEAN, defaultValue: false },
       is_read_only: { type: DataTypes.BOOLEAN, defaultValue: true },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

AppUserInboxModel.init(defineParams, {
       paranoid: true,
       indexes: [
              {
                     fields: ["from_uid"],
              },
              {
                     fields: ["from_username"],
              },
              {
                     fields: ["to_uid"],
              },
              {
                     fields: ["to_username"],
              },
              {
                     fields: ["title"],
              },
              {
                     fields: ["is_welcome"],
              },
       ],
       tableName: AppUserInboxModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppUserInboxModel,
};
