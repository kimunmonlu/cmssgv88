const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppAnnouncementModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_announcements";
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       admin_uid: { type: DataTypes.INTEGER, allowNull: true }, // uid của admin
       admin_username: { type: DataTypes.STRING, allowNull: true }, // tên admin
       title: { type: DataTypes.STRING, allowNull: false, defaultValue: "" },
       content: {
              type: DataTypes.TEXT,
              allowNull: false,
              defaultValue: "",
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

AppAnnouncementModel.init(defineParams, {
       paranoid: true,
       indexes: [
              {
                     fields: ["admin_uid"],
              },
              {
                     fields: ["admin_username"],
              },
              {
                     fields: ["title"],
              },
       ],
       tableName: AppAnnouncementModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppAnnouncementModel,
};
