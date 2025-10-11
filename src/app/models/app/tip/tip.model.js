const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameConstant = require("@Utils/contanst/game");

class AppUserTipModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_user_tips";
       static GAME_NAME = GameConstant.GAME_NAME;
       static GAME_TYPE = GameConstant.GAME_TYPE;
       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       game_name: {
              type: DataTypes.ENUM(Object.values(AppUserTipModel.GAME_NAME)),
              allowNull: false,
       },
       game_type: {
              type: DataTypes.ENUM(Object.values(AppUserTipModel.GAME_TYPE)),
              allowNull: false,
       },
       room_code: { type: DataTypes.STRING, allowNull: true },
       session: { type: DataTypes.INTEGER, allowNull: true },
       uid: { type: DataTypes.INTEGER, allowNull: false }, // uid của đối tác
       username: { type: DataTypes.STRING, allowNull: false }, // tên đối tác
       dealer_uid: { type: DataTypes.INTEGER, allowNull: false }, // uid của đối tác
       dealer_username: { type: DataTypes.STRING, allowNull: false }, // tên đối tác
       amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số tiền của giao động
       user_before_balance: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số dư trước giao dịch
       user_after_balance: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số dư sau giao dịch
       dealer_before_balance: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
       }, // số dư trước giao dịch
       dealer_after_balance: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
       }, // số dư sau giao dịch
       note: {
              // ghi chú thêm
              type: DataTypes.STRING(500),
              allowNull: true,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

AppUserTipModel.init(StructorEntity, {
       paranoid: true,
       indexes: [
              { fields: ["game_name"] },
              { fields: ["room_code"] },
              { fields: ["session"] },
              { fields: ["uid"] },
              { fields: ["username"] },
              { fields: ["dealer_uid"] },
              { fields: ["dealer_username"] },
              { fields: ["note"] },
       ],
       tableName: AppUserTipModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AppUserTipModel.scopes,
       sequelize,
});

module.exports = {
       AppUserTipModel: AppUserTipModel,
};
