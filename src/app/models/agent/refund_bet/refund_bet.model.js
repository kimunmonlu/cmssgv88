const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");

class AgentUserRefundBetModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "agent_user_refund_bets";

       static GAME_TYPE_ENUM = {
              SYSTEM: "game_system",
              API: "game_api",
              LOTTERY: "game_lottery",
              SPORT: "game_sport",
       };

       static GAME_NAME_ENUM = {
              XOCDIA: "xocdia",
              SICBO: "sicbo",
              API: "api",
       };

       static REFUND_BY_ENUM = {
              XOCDIA: "xocdia",
              XOCDIA_CONTRACTOR: "xocdia_contractor",
              SICBO: "sicbo",
              SICBO_CONTRACTOR: "sicbo_contractor",
              API: "api"
       };

       static REFUND_TYPE_ENUM = {
              VALID_BET: "valid_bet", // hoàn trả theo số tiền cược
              WIN_LOSE: "win_lose", // hoàn trả  theo số tiền thắng/thua
       };

       static REFUND_STATUS_ENUM = {
              PENDING: "pending",
              SUCCESS: "success",
              FAILED: "failed", // hoàn trả thất bại
              CANCELLED: "cancelled", // hoàn trả bị hủy
       };

       static scopes = {
              withAgentInfo() {
                     return {
                            include: [
                                   {
                                          model: AgentUserModel,
                                          as: "agent_user_info",
                                          foreignKey: "uid",
                                          attributes: ["id", "username", "referral_code"],
                                   }
                            ],
                     };
              },
              withUserInfo() {
                     return {
                            include: [
                                   {
                                          model: AppUserModel,
                                          as: "userInfo",
                                          foreignKey: "user_id",
                                          attributes: ["id", "username", "nickname"],
                                   }
                            ],
                     };
              },
              byAgentUsername(username) {
                     return {
                            include: [
                                   {
                                          model: AgentUserModel,
                                          as: "agent_user_info",
                                          where: { username },
                                   },
                            ],
                     };
              },
              byAgentUid(uid) {
                     return {
                            include: [
                                   {
                                          model: AgentUserModel,
                                          as: "agent_user_info",
                                          where: { id: uid },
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
              byUserUid(user_id) {
                     return {
                            include: [
                                   {
                                          model: AppUserModel,
                                          as: "userInfo",
                                          where: { id: user_id },
                                   },
                            ],
                     };
              },
              byUserUsername(username) {
                     return {
                            include: [
                                   {
                                          model: AppUserModel,
                                          as: "userInfo",
                                          where: { username },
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
       uid: {
              type: DataTypes.INTEGER,
              allowNull: false,
              comment:
              "UID của đại lý",
       },
       user_id: {
              type: DataTypes.INTEGER,
              allowNull: false,
              comment:
              "UID của người chơi",
       },
       game_type: {
              type: DataTypes.ENUM(Object.values(AgentUserRefundBetModel.GAME_TYPE_ENUM)),
              allowNull: false,
              comment:
              "Loại trò chơi",
       },
       game_name: {
              type: DataTypes.ENUM(Object.values(AgentUserRefundBetModel.GAME_NAME_ENUM)),
              allowNull: false,
              comment:
              "Tên trò chơi",
       },
       refund_type: {
              type: DataTypes.ENUM(Object.values(AgentUserRefundBetModel.REFUND_TYPE_ENUM)),
              allowNull: false,
              comment:
              "Loại hoàn trả",
       },
       refund_by: {
              type: DataTypes.ENUM(Object.values(AgentUserRefundBetModel.REFUND_BY_ENUM)),
              allowNull: false,
              comment:
              "hoàn trả cho hành động nào",
       },
       bet_order_id: {
              type: DataTypes.INTEGER,
              allowNull: false,
              comment: "Mã cược của người chơi",
       },
       percent_refund: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment: "Phần trăm được hoàn trả",
       },
       refund_amount: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment: "Số tiền hoàn trả",
       },
       refund_time: {
              type: DataTypes.DATE,
              allowNull: true,
              comment: "Thời gian hoàn trả",
       },
       status: {
              type: DataTypes.ENUM(Object.values(AgentUserRefundBetModel.REFUND_STATUS_ENUM)),
              allowNull: false,
              comment: "Trạng thái hoàn trả",
              defaultValue: AgentUserRefundBetModel.REFUND_STATUS_ENUM.PENDING,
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

AgentUserRefundBetModel.init(Entity, {
       paranoid: true,
       indexes: [
              { fields: ["uid"] },
              { fields: ["user_id"] },
              { fields: ["game_type"] },
              { fields: ["bet_order_id"] },
              { fields: ["game_name"] },
              { fields: ["refund_type"] },
              { fields: ["status"] },
       ],
       tableName: AgentUserRefundBetModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AgentUserRefundBetModel.scopes,
       sequelize,
});

module.exports = {
       AgentUserRefundBetModel,
       AgentUserRefundBetEnties: Entity,
};
