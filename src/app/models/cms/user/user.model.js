const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const PwdValidate = require("@Utils/string/password");
const { randomString } = require("@Utils/string/random");
const { CmsUserPermissionModel } = require("../perms/permission.model");

class CmsUserModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "cms_users";

       static ACCOUNT_TYPE_ENUM = {
              SUPER_ADMIN: "super_admin",
              ADMIN: "admin",
              MODER: "moder",
              SALER: "saler",
       };

       static STATUS_ENUM = {
              ACTIVE: "active",
              PENDING: "pending",
              BLOCKED: "blocked",
       };

       static ROLE_ENUM = {
              SUPER_ADMIN: "super_admin",
              CUSTOM: "custom",
       };

       static IS_ONLINE = {
              TRUE: true,
              FALSE: false,
       };

       static scopes = {
              withPermissions() {
                     return {
                            include: [
                                   {
                                          model: CmsUserPermissionModel,
                                          as: "permissions",
                                          attributes: ["id", "position", "allow"],
                                   },
                            ],
                     };
              },
       };
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       account_type: {
              type: DataTypes.ENUM({
                     values: Object.values(CmsUserModel.ACCOUNT_TYPE_ENUM),
              }),
              defaultValue: CmsUserModel.ACCOUNT_TYPE_ENUM.SUPER_ADMIN,
       },
       role: {
              type: DataTypes.ENUM({
                     values: Object.values(CmsUserModel.ROLE_ENUM),
              }),
              defaultValue: CmsUserModel.ROLE_ENUM.CUSTOM,
       },
       position: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       name: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       username: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       email: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       phone: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       password: {
              type: DataTypes.STRING,
              allowNull: false,
              get() {
                     return this.getDataValue("password");
              },
              set(value) {
                     // Storing passwords in plaintext in the database is terrible.
                     // Hashing the value with an appropriate cryptographic hash function is better.
                     this.setDataValue("password", PwdValidate.generatePassword(value));
              },
       },
       balance: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(CmsUserModel.STATUS_ENUM),
              }),
              defaultValue: CmsUserModel.STATUS_ENUM.ACTIVE,
       },
       security_token: {
              type: DataTypes.STRING,
              allowNull: false,
              get() {
                     return this.getDataValue("security_token");
              },
              set(value) {
                     this.setDataValue("security_token", randomString(10));
              },
       },
       avatar: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       is_online: {
              type: DataTypes.BOOLEAN,
              defaultValue: CmsUserModel.IS_ONLINE.FALSE,
       },
       ip: {
              type: DataTypes.STRING,
              allowNull: true,
              defaultValue: null,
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

CmsUserModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["username"],
              },
              {
                     unique: true,
                     fields: ["email"],
              },
              {
                     unique: true,
                     fields: ["phone"],
              },
       ],
       tableName: CmsUserModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: CmsUserModel.scopes,
       sequelize,
});

CmsUserModel.findByUsername = async (username) => {
       const user = await CmsUserModel.findOne({
              where: { username },
       });
       if (user == null) {
              return null;
       } else {
              return user;
       }
};

CmsUserModel.findByEmail = async (email) => {
       const user = await CmsUserModel.findOne({
              where: { email },
       });
       if (user == null) {
              return null;
       } else {
              return user;
       }
};

CmsUserModel.findByID = async (userId) => {
       const user = await CmsUserModel.findOne({
              where: {
                     id: userId,
                     // status: CmsUserModel.STATUS_ENUM.ACTIVE
              },
       });
       if (user == null) {
              return null;
       } else {
              return user;
       }
};

CmsUserModel.findByPhoneNumber = async (PhoneNumber) => {
       const user = await CmsUserModel.findOne({
              where: { phone: PhoneNumber },
       });
       if (user == null) {
              return null;
       } else {
              return user;
       }
};

module.exports = { CmsUserModel };
