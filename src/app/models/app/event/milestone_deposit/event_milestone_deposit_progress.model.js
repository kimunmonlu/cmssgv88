const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppEventMilestoneDepositProgressModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_event_milestone_deposit_progress";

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
       uid: { type: DataTypes.INTEGER, allowNull: false }, // id của bảng app_users
       username: { type: DataTypes.STRING, allowNull: false }, // username của bảng app_users
       milestoneDepositId: { type: DataTypes.INTEGER, allowNull: false }, // id của bảng app_event_milestone_deposit
       milestoneAmount: { type: DataTypes.DECIMAL(19, 2), allowNull: false }, // 100000000, 200000000, 300000000, 400000000, 500000000, 600000000, 700000000, 800000000, 900000000, 1000000000 v.vv
       requiredBettingAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số tiền cược yêu cầu để nhận thưởng mốc tương ứng (totalDepositAmount * bettingRoundRequired)
       rewardAmount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // tổng tiền thưởng sẽ nhận khi đạt được milestone này
       isReceived: { type: DataTypes.BOOLEAN, defaultValue: false }, // người chơi đã nhận thưởng chưa
       receivedTime: { type: DataTypes.DATE, allowNull: true }, // thời gian nhận thưởng mốc này
       event_status: { type: DataTypes.ENUM({ values: Object.values(AppEventMilestoneDepositProgressModel.EVENT_STATUS_ENUM) }), defaultValue: AppEventMilestoneDepositProgressModel.EVENT_STATUS_ENUM.ACTIVE },
};

AppEventMilestoneDepositProgressModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     fields: ["uid"],
              },
              {
                     fields: ["username"],
              },
              {
                     fields: ["milestoneDepositId"],
              },
       ],
       tableName: AppEventMilestoneDepositProgressModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppEventMilestoneDepositProgressModel,
};
