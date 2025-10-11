/*****
 * Biến động số dư trong phòng game Xoc Dia (chỉ với phòng riêng)
 * phòng chung là biến động số dư chung ở model khác
 */

const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameXocdiaBalanceFluctModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_balance_fluctuations";

       static TRANSACTION_ACTION_TYPE_ENUM = {
              PLUS: "plus", // cộng
              MINUS: "minus", // trừ
              BALANCE: "balance", // không giao động
       };
       static STATUS_ENUM = {
              SUCCESS: "success", // thành công
              PENDING: "pending", // đang xử lý
              REJECT: "reject", // bị từ chối
              ERROR: "error", // bị lỗi
       };
       static TRANSACTION_TYPE_ENUM = {
              GAME_BET: "game_bet", // cược game
              GAME_REPEAT_BET: "game_repeat_bet", // lặp lại cược game
              GAME_REFURN_BET: "game_refurn_bet", // hoàn tiền cược
              GAME_CANCEL_BET: "game_cancel_bet", // hủy cược game
              GAME_WIN: "game_win", // thắng game
              GAME_LOSE: "game_lose", // thua game
              GAME_CONTRACTOR_LOSE: "game_contractor_lose", // thua game
              GAME_CONTRACTOR_WIN: "game_contractor_win", // thắng game
              GAME_TIP: "game_tip", // típ game
              GAME_CUSTOMER_TIPS: "game_customer_tips", // khách hàng típ tiền boa cho delear
              GAME_PUBLISHER_TRANSFER_TO_OWNER: "game_publisher_transfer_to_owner", // nhà phát hành chuyển tiền cho chủ phòng
              GAME_OWNER_TRANSFER_TO_PLAYER: "game_owner_transfer_to_player", // chuyển tiền cho người chơi
              GAME_PLAYER_RECEIVE_BALANCE_FROM_OWNER: "game_player_receive_balance_from_owner", // người chơi nhận tiền chuyển từ chủ phòng
              ADMIN_CANCEL_SESSION: "admin_cancel_session", // hủy phiên trò chơi
       };
       static scopes = {};
}

const Entity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       admin_uid: { type: DataTypes.INTEGER, allowNull: true }, // uid của admin
       admin_username: { type: DataTypes.STRING, allowNull: true }, // tên admin
       uid: { type: DataTypes.INTEGER, allowNull: false }, // uid của đối tác
       username: { type: DataTypes.STRING, allowNull: false }, // tên đối tác
       action_type: {
              // kiểu giao dịch
              type: DataTypes.ENUM({
                     values: Object.values(GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       type: {
              // kiểu giao động (cộng hoặc trừ)
              type: DataTypes.ENUM({
                     values: Object.values(GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       session: { type: DataTypes.INTEGER, allowNull: false }, // session
       amount: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số tiền của giao động
       before_balance: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số dư trước giao dịch
       after_balance: { type: DataTypes.DECIMAL(19, 2), defaultValue: 0 }, // số dư sau giao dịch
       note: {
              // ghi chú thêm
              type: DataTypes.STRING(500),
              allowNull: true,
       },
       status: {
              // kiểu giao dịch
              type: DataTypes.ENUM({
                     values: Object.values(GameXocdiaBalanceFluctModel.STATUS_ENUM),
              }),
              allowNull: false,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameXocdiaBalanceFluctModel.init(Entity, {
       paranoid: true,
       indexes: [
              { fields: ["admin_uid"] },
              { fields: ["admin_username"] },
              { fields: ["uid"] },
              { fields: ["username"] },
              { fields: ["note"] },
              { fields: ["room_code"] },
              { fields: ["session"] },
       ],
       tableName: GameXocdiaBalanceFluctModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaBalanceFluctModel.scopes,
       sequelize,
});

GameXocdiaBalanceFluctModel.createBalaceFluct = async (
       admin_uid = null,
       admin_username = null,
       room_code = null,
       session = null,
       uid = null,
       username = null,
       action_type = null,
       type = null,
       amount = null,
       before_balance = null,
       after_balance = null,
       note = "",
       status = GameXocdiaBalanceFluctModel.STATUS_ENUM.SUCCESS,
) => {
       try {
              return await GameXocdiaBalanceFluctModel.create({
                     admin_uid,
                     admin_username,
                     room_code,
                     session,
                     uid,
                     username,
                     action_type,
                     type,
                     amount,
                     before_balance,
                     after_balance,
                     note,
                     status,
              });
       } catch (e) {
              console.log(e);
       }
};

module.exports = {
       GameXocdiaBalanceFluctModel,
       // createBalaceFluct
};
