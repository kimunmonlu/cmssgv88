const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const PwdValidate = require("@Utils/string/password");
const { AgentConfigModel } = require("@Models/agent/config/config.model");

// const { AppRoleListModel } = require("@Models/app/role/role_list.model");
// const {
//   AppRolePermissionModel,
// } = require("@Models/app/role/role_permission.model");

class AgentUserModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "agent_users";

       static STATUS_ENUM = {
              ACTIVE: "active",
              PENDING: "pending",
              BLOCKED: "blocked",
       };
       static ACCOUNT_TYPE_ENUM = {
              CUSTOMER: "customer",
              AGENCY: "agency",
       };
       static VERIFY_ENUM = {
              TRUE: true,
              FALSE: false,
       };
       static IS_ONLINE = {
              TRUE: true,
              FALSE: false,
       };

       static scopes = {
              withConfig() {
                     return {
                            include: [
                                   {
                                          model: AgentConfigModel,
                                          as: "agent_config_info",
                                          attributes: { exclude: ["id", "uid", "createdAt", "updatedAt", "deletedAt"] },
                                   },
                            ],
                     };
              },
              // withAgencyInfo() {
              //     return {
              //         include: [
              //             {
              //                 model: AgencyModel,
              //                 as: "AgencyInfo"
              //             }
              //         ]
              //     }
              // },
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
       account_type: {
              type: DataTypes.ENUM({
                     values: Object.values(AgentUserModel.ACCOUNT_TYPE_ENUM),
              }),
              defaultValue: AgentUserModel.ACCOUNT_TYPE_ENUM.CUSTOMER,
       },
       name: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       username: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       // mã giới thiệu
       referral_code: {
              type: DataTypes.STRING,
              allowNull: false,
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
       balance: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(AgentUserModel.STATUS_ENUM),
              }),
              defaultValue: AgentUserModel.STATUS_ENUM.ACTIVE,
       },
       verify: {
              type: DataTypes.BOOLEAN,
              defaultValue: AgentUserModel.VERIFY_ENUM.FALSE,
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
       is_online: {
              type: DataTypes.BOOLEAN,
              defaultValue: AgentUserModel.IS_ONLINE.FALSE,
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

AgentUserModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["username"],
              },
              {
                     unique: true,
                     fields: ["referral_code"],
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
       ],
       tableName: AgentUserModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AgentUserModel.scopes,
       sequelize,
});

AgentUserModel.findByUsername = async (username) => {
       const user = await AgentUserModel.findOne({ where: { username } });
       return !!user ? user : null;
};

AgentUserModel.findByEmail = async (email) => {
       const user = await AgentUserModel.findOne({ where: { email } });
       return !!user ? user : null;
};

AgentUserModel.findByID = async (userId) => {
       const user = await AgentUserModel.findOne({ where: { id: userId } });
       return !!user ? user : null;
};

AgentUserModel.findByPhoneNumber = async (PhoneNumber) => {
       const user = await AgentUserModel.findOne({
              where: { phone: PhoneNumber },
       });
       return !!user ? user : null;
};

module.exports = {
       AgentUserModel,
       AppUserEnties: Entity,
};
