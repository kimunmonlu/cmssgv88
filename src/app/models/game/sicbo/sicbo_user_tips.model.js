const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
// const UserMod = require("@Models/User/User");

class GameSicboUserTipModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_sicbo_user_tips";

       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       room_code: { type: DataTypes.STRING, allowNull: false },
       session: { type: DataTypes.INTEGER, allowNull: false },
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

GameSicboUserTipModel.init(StructorEntity, {
       paranoid: true,
       indexes: [
              { fields: ["room_code"] },
              { fields: ["session"] },
              { fields: ["uid"] },
              { fields: ["username"] },
              { fields: ["dealer_uid"] },
              { fields: ["dealer_username"] },
              { fields: ["note"] },
       ],
       tableName: GameSicboUserTipModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameSicboUserTipModel.scopes,
       sequelize,
});

module.exports = {
       GameSicboUserTipModel: GameSicboUserTipModel,
       GameSicboUserTipEntity: StructorEntity,
};
