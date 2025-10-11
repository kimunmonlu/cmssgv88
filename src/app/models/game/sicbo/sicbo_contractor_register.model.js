const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameSicboContractorRegisterModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_sicbo_contractor_register";

       // có phải hiện tại đang là người chỉ định hay không
       static IS_CURRENT_ENUM = {
              TRUE: true,
              FALSE: false,
       };

       static STATUS_ENUM = {
              PENDING: "pending", // đang chờ tới lượt
              ACTIVE: "active", // đang hoạt động
              CANCEL: "cancel", // bị hủy bỏ bởi người dùng
              REJECT: "reject", // bị từ chối bởi cms
       };

       static IS_NEXT_CANCEL = {
              TRUE: true,
              FALSE: false,
       };

       static IS_NEXT_PRIORITY = {
              TRUE: true,
              FALSE: false,
       };

       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       username: { type: DataTypes.STRING, allowNull: false },
       is_current: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameSicboContractorRegisterModel.IS_CURRENT_ENUM.FALSE,
              allowNull: false,
       },
       is_next_cancel: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameSicboContractorRegisterModel.IS_NEXT_CANCEL.FALSE,
              allowNull: false,
       },
       is_next_priority: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameSicboContractorRegisterModel.IS_NEXT_PRIORITY.FALSE,
              allowNull: false,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(GameSicboContractorRegisterModel.STATUS_ENUM),
              }),
              allowNull: false,
       },
       start_time: {
              type: DataTypes.DATE,
              allowNull: true,
       },
       end_time: {
              type: DataTypes.DATE,
              allowNull: true,
       },
       end_holding_time: {
              type: DataTypes.DATE,
              allowNull: true,
       },
       description: { type: DataTypes.STRING, allowNull: true },
       before_balance: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: true,
              defaultValue: 0,
       },
       after_balance: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: true,
              defaultValue: 0,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameSicboContractorRegisterModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["uid"] }, { fields: ["username"] }],
       tableName: GameSicboContractorRegisterModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameSicboContractorRegisterModel.scopes,
       sequelize,
});

module.exports = {
       GameSicboContractorRegisterModel,
       GameSicboContractorRegisterEntity: StructorEntity,
};
