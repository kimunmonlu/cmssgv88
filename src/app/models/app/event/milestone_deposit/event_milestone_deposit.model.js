const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppEventMilestoneDepositModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_event_milestone_deposits";

       // event status
       // admin có quyền tắt hay bật event này, tránh lạm dụng
       static EVENT_STATUS_ENUM = {
              ACTIVE: "active",
              INACTIVE: "inactive",
       };

       // scopes
       static scopes = {};
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: false },
       weekStart: { type: DataTypes.DATE, allowNull: false }, // tuần này tính từ đầu t2 tới cuối ngày chủ nhật
       totalDepositAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // tổng tiền đã nạp tuần này tính từ đầu t2 tới cuối ngày chủ nhật (sẽ reset)
       currentMilestone: { type: DataTypes.DECIMAL(19, 2), allowNull: true }, // mốc hiện tại người chơi đã đạt được tương ứng với tổng tiền nạp
       totalBettingAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // tổng tiền đã cược tuần này tính từ đầu t2 tới cuối ngày chủ nhật (sẽ reset)
       totalRewardReceived: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // tổng tiền thưởng đã nhận (sẽ reset)
       event_status: { type: DataTypes.ENUM({ values: Object.values(AppEventMilestoneDepositModel.EVENT_STATUS_ENUM) }), defaultValue: AppEventMilestoneDepositModel.EVENT_STATUS_ENUM.ACTIVE },
};

AppEventMilestoneDepositModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     fields: ["uid"],
              },
              {
                     fields: ["username"],
              },
              {
                     fields: ["weekStart"],
              },
       ],
       tableName: AppEventMilestoneDepositModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppEventMilestoneDepositModel,
};
