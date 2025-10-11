const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

const { AppUserModel } = require("@Models/app/user/user.model");

class AppUserRefundBetModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_user_refund_bets";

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
              withUserInfo() {
                     return {
                            include: [
                                   {
                                          model: AppUserModel,
                                          as: "userInfo",
                                          foreignKey: "uid",
                                          attributes: ["id", "username", "nickname"],
                                   }
                            ],
                     };
              },
              byUsername(username) {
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
              byUid(uid) {
                     return {
                            include: [
                                   {
                                          model: AppUserModel,
                                          as: "userInfo",
                                          where: { id: uid },
                                   },
                            ],
                     };
              }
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
              "UID của người chơi",
       },
       game_type: {
              type: DataTypes.ENUM(Object.values(AppUserRefundBetModel.GAME_TYPE_ENUM)),
              allowNull: false,
              comment:
              "Loại trò chơi",
       },
       game_name: {
              type: DataTypes.ENUM(Object.values(AppUserRefundBetModel.GAME_NAME_ENUM)),
              allowNull: false,
              comment:
              "Tên trò chơi",
       },
       refund_type: {
              type: DataTypes.ENUM(Object.values(AppUserRefundBetModel.REFUND_TYPE_ENUM)),
              allowNull: false,
              comment:
              "Loại hoàn trả",
       },
       refund_by: {
              type: DataTypes.ENUM(Object.values(AppUserRefundBetModel.REFUND_BY_ENUM)),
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
              type: DataTypes.ENUM(Object.values(AppUserRefundBetModel.REFUND_STATUS_ENUM)),
              allowNull: false,
              comment: "Trạng thái hoàn trả",
              defaultValue: AppUserRefundBetModel.REFUND_STATUS_ENUM.PENDING,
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

AppUserRefundBetModel.init(Entity, {
       paranoid: true,
       indexes: [
              { fields: ["uid"] },
              { fields: ["game_type"] },
              { fields: ["bet_order_id"] },
              { fields: ["game_name"] },
              { fields: ["refund_type"] },
              { fields: ["status"] },
       ],
       tableName: AppUserRefundBetModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AppUserRefundBetModel.scopes,
       sequelize,
});

module.exports = {
       AppUserRefundBetModel,
       AppUserRefundBetEnties: Entity,
};
