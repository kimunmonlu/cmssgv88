const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppUserUpdateLogModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_user_update_log";

       /*** ENUMS ***/
       static UPDATED_BY_TYPE_ENUM = {
              APP: "app",
              CMS: "cms",
              AGENT: "agent",
       };

       /*** FIELD NAMES ***/
       static FIELD_NAME_ENUM = {
              PHONE: "phone",
              EMAIL: "email",
              NAME: "name",
              USERNAME: "username",
              NICKNAME: "nickname",
              AVATAR: "avatar",
              PASSWORD: "password",
              STATUS: "status",
              VERIFY: "verify",
              ACCOUNT_TYPE: "account_type",
              ROLE: "role",
              BALANCE: "balance",
              IS_BLOCK_CHAT: "is_block_chat",
              TELEGRAM_ID: "telegram_id",
              REFERRAL_UID: "referral_uid",
       };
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
       field_name: {
              type: DataTypes.STRING(50),
              allowNull: false,
              comment: "Name of the field that was updated",
       },
       old_value: {
              type: DataTypes.TEXT,
              allowNull: true,
              comment: "Old value before update",
       },
       new_value: {
              type: DataTypes.TEXT,
              allowNull: true,
              comment: "New value after update",
       },
       updated_by: {
              type: DataTypes.INTEGER,
              allowNull: false,
              comment: "ID of user who made the update",
       },
       updated_by_type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppUserUpdateLogModel.UPDATED_BY_TYPE_ENUM),
              }),
              allowNull: false,
              defaultValue: AppUserUpdateLogModel.UPDATED_BY_TYPE_ENUM.APP,
              comment: "Type of user who made the update",
       },
       ip: {
              type: DataTypes.STRING(45),
              allowNull: true,
              comment: "IP address (IPv4 or IPv6)",
       },
       user_agent: {
              type: DataTypes.TEXT,
              allowNull: true,
              comment: "Full user agent string",
       },
       note: {
              type: DataTypes.TEXT,
              allowNull: true,
              comment: "Additional notes or reason for update",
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

AppUserUpdateLogModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     fields: ["uid"],
              },
              {
                     fields: ["field_name"],
              },
              {
                     fields: ["updated_by"],
              },
              {
                     fields: ["updated_by_type"],
              },
              {
                     fields: ["createdAt"],
              },
              {
                     fields: ["uid", "field_name"],
              },
       ],
       tableName: AppUserUpdateLogModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

// Helper methods
AppUserUpdateLogModel.createLog = async (logData) => {
       return await AppUserUpdateLogModel.create(logData);
};

AppUserUpdateLogModel.createMultipleLogs = async (logsData) => {
       return await AppUserUpdateLogModel.bulkCreate(logsData);
};

AppUserUpdateLogModel.findByUserId = async (uid, options = {}) => {
       const { limit = 50, field_name = null, order = [["createdAt", "DESC"]] } = options;
       
       const where = { uid };
       if (field_name) where.field_name = field_name;

       return await AppUserUpdateLogModel.findAll({
              where,
              order,
              limit,
       });
};

AppUserUpdateLogModel.findByFieldName = async (uid, field_name, limit = 10) => {
       return await AppUserUpdateLogModel.findAll({
              where: { uid, field_name },
              order: [["createdAt", "DESC"]],
              limit,
       });
};

AppUserUpdateLogModel.getLatestUpdate = async (uid, field_name) => {
       return await AppUserUpdateLogModel.findOne({
              where: { uid, field_name },
              order: [["createdAt", "DESC"]],
       });
};

module.exports = {
       AppUserUpdateLogModel,
       AppUserUpdateLogEnties: Entity,
};

