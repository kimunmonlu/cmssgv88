const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const PwdValidate = require("@Utils/string/password");

const { AgentUserModel } = require("@Models/agent/user/user.model");

const { AppRoleListModel } = require("@Models/app/role/role_list.model");
const { AppRolePermissionModel } = require("@Models/app/role/role_permission.model");

class AppUserModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_users";

       static STATUS_ENUM = {
              ACTIVE: "active",
              PENDING: "pending",
              BLOCKED: "blocked",
       };
       static ACCOUNT_TYPE_ENUM = {
              CUSTOMER: "customer",
              AGENCY: "agency",
              DEALER: "dealer",
       };
       static VERIFY_ENUM = {
              TRUE: true,
              FALSE: false,
       };
       static IS_BOT = {
              TRUE: true,
              FALSE: false,
       };
       static IS_ONLINE = {
              TRUE: true,
              FALSE: false,
       };
       static IS_BLOCK_CHAT = {
              TRUE: true,
              FALSE: false,
       };

       static scopes = {
              withRole() {
                     return {
                            include: [
                                   {
                                          model: AppRoleListModel,
                                          as: "user_role",
                                          attributes: ["id", "role_name", "role_permisstions_id", "is_default"],
                                          include: [
                                                 {
                                                        model: AppRolePermissionModel,
                                                        as: "role_permission",
                                                        attributes: ["id", "permission_name", "permissions_allow"],
                                                 },
                                          ],
                                   },
                            ],
                     };
              },
              withAgentInfo() {
                     return {
                            include: [
                                   {
                                          model: AgentUserModel,
                                          as: "agent_user_info",
                                          attributes: ["id", "name", "username", "referral_code"],
                                   },
                            ],
                     };
              },
              byAgentReferralCode(referral_code) {
                     return {
                            include: [
                                   {
                                          model: AgentUserModel,
                                          as: "agent_user_info",
                                          where: { referral_code },
                                   },
                            ],
                     };
              },
              // withRoleAgency() {
              //     return {
              //         where: { role: UserModel.ROLE_ENUM.AGENCY }
              //     }
              // },
              // withRoleUser() {
              //     return {
              //         where: { role: UserModel.ROLE_ENUM.USER }
              //     }
              // },
              // withBankUser() {
              //     return {
              //         include: [
              //             {
              //                 model: BankUserModel,
              //                 as: "BankUser",
              //                 //attributes: { exclude: ["password", "deletedAt", "code", "role", "updatedAt"] },
              //             },
              //         ]
              //     }
              // },
              // byAgencyCode(code) {
              //     return {
              //         include: [
              //             {
              //                 model: AgencyModel,
              //                 as: "AgencyInfo",
              //                 where: { code }
              //             }
              //         ]
              //     }
              // },
       };
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       is_bot: {
              type: DataTypes.BOOLEAN,
              defaultValue: AppUserModel.IS_BOT.FALSE,
       },
       referral_uid: {
              type: DataTypes.INTEGER,
              allowNull: true,
              defaultValue: null,
       },
       account_type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppUserModel.ACCOUNT_TYPE_ENUM),
              }),
              defaultValue: AppUserModel.ACCOUNT_TYPE_ENUM.CUSTOMER,
       },
       name: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       username: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       nickname: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       email: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       phone: {
              type: DataTypes.STRING,
              allowNull: true,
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
       role: {
              type: DataTypes.INTEGER,
              allowNull: false,
       },
       balance: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(AppUserModel.STATUS_ENUM),
              }),
              defaultValue: AppUserModel.STATUS_ENUM.ACTIVE,
       },
       verify: {
              type: DataTypes.BOOLEAN,
              defaultValue: AppUserModel.VERIFY_ENUM.FALSE,
       },
       security_token: {
              type: DataTypes.STRING,
              get() {
                     return this.getDataValue("security_token");
              },
              set(value) {
                     this.setDataValue("security_token", PwdValidate.generatePassword(value));
              },
       },
       avatar: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       telegram_id: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       is_block_chat: {
              type: DataTypes.BOOLEAN,
              defaultValue: AppUserModel.IS_BLOCK_CHAT.FALSE,
       },
       is_online: {
              type: DataTypes.BOOLEAN,
              defaultValue: AppUserModel.IS_ONLINE.FALSE,
       },
       ip: {
              type: DataTypes.STRING,
              allowNull: true,
              defaultValue: null,
       },
       last_login_time: {
              type: DataTypes.DATE,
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

AppUserModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["username"],
              },
              {
                     unique: true,
                     fields: ["nickname"],
              },
              {
                     fields: ["email"],
              },
              {
                     unique: true,
                     fields: ["phone"],
              },
              {
                     fields: ["ip"],
              },
              {
                     fields: ["referral_uid"],
              },
       ],
       tableName: AppUserModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AppUserModel.scopes,
       sequelize,
});

AppUserModel.findByUsername = async (username) => {
       const user = await AppUserModel.findOne({ where: { username } });
       return !!user ? user : null;
};

AppUserModel.findByEmail = async (email) => {
       const user = await AppUserModel.findOne({ where: { email } });
       return !!user ? user : null;
};

AppUserModel.findByID = async (userId) => {
       const user = await AppUserModel.findOne({ where: { id: userId } });
       return !!user ? user : null;
};

AppUserModel.findByPhoneNumber = async (PhoneNumber) => {
       const user = await AppUserModel.findOne({
              where: { phone: PhoneNumber },
       });
       return !!user ? user : null;
};

module.exports = {
       AppUserModel,
       AppUserEnties: Entity,
};
