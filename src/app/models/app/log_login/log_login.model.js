const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppLogLoginModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_log_login";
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
              comment: "User ID from app_users table",
       },
       ip: {
              type: DataTypes.STRING(45),
              allowNull: true,
              comment: "IP address (IPv4 or IPv6)",
       },
       os: {
              type: DataTypes.STRING(100),
              allowNull: true,
              comment: "Operating system",
       },
       browser: {
              type: DataTypes.STRING(100),
              allowNull: true,
              comment: "Browser name",
       },
       user_agent: {
              type: DataTypes.TEXT,
              allowNull: true,
              comment: "Full user agent string",
       },
       device:{
              type: DataTypes.TEXT,
              allowNull: true,
              comment: "Full user agent string",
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

AppLogLoginModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     fields: ["uid"],
              },
              {
                     fields: ["ip"],
              },
              {
                     fields: ["createdAt"],
              },
       ],
       tableName: AppLogLoginModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

// Helper methods
AppLogLoginModel.createLog = async (logData) => {
       return await AppLogLoginModel.create(logData);
};

AppLogLoginModel.findByUserId = async (uid, limit = 10) => {
       return await AppLogLoginModel.findAll({
              where: { uid },
              order: [["createdAt", "DESC"]],
              limit,
       });
};

AppLogLoginModel.findByIP = async (ip, limit = 10) => {
       return await AppLogLoginModel.findAll({
              where: { ip },
              order: [["createdAt", "DESC"]],
              limit,
       });
};

module.exports = {
       AppLogLoginModel,
       AppLogLoginEnties: Entity,
};

