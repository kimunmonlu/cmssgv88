const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameConstant = require("@Utils/contanst/game");

class AppUserBalanceFluctModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_user_balance_fluctuations";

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
              ADMIN_ADD_BALANCE: "admin_add_balance", // admin cộng tiền
              ADMIN_SUB_BALANCE: "admin_sub_balance", // admin trừ tiền

              PAYMENT_DEPOSIT: "payment_deposit", // nạp tiền vào
              PAYMENT_WITHDRAW: "payment_withdraw", // rút tiền ra
              PAYMENT_WITHDRAW_REJECT: "payment_withdraw_reject", // từ chối rút tiền
              TRANSFER_BALANCE_TO_PLAYER: "transfer_balance_to_player", // chuyển tiền cho người chơi
              RECIVER_BALANCE_FROM_PLAYER: "reciver_balance_from_player", // nhận tiền từ người chơi
              GAME_TRANSFER_TO: "game_transfer_to", // chuyển quỹ vào game
              GAME_TRANSFER_FROM: "game_transfer_from", // chuyển quỹ từ game về ví chính

              GAME_BET: "game_bet", // cược game
              GAME_CANCEL_BET: "game_cancel_bet", // hủy cược game
              GAME_REPEAT_BET: "game_repeat_bet", // lặp lại cược game
              GAME_REFURN_BET: "game_refurn_bet", // hoàn tiền cược
              GAME_CONTRACTOR_LOSE: "game_contractor_lose", // thua game
              GAME_CONTRACTOR_WIN: "game_contractor_win", // thắng game
              GAME_WIN: "game_win", // thắng game
              GAME_LOSE: "game_lose", // thua game
              GAME_TIP: "game_tip", // típ game
              GAME_CUSTOMER_TIPS: "game_customer_tips", // khách hàng típ tiền boa cho delear
              GAME_PUBLISHER_TRANSFER_TO_OWNER: "game_publisher_transfer_to_owner", // nhà phát hành chuyển tiền cho chủ phòng
              GAME_OWNER_TRANSFER_TO_PLAYER: "game_owner_transfer_to_player", // chuyển tiền cho người chơi
              GAME_PLAYER_RECEIVE_BALANCE_FROM_OWNER: "game_player_receive_balance_from_owner", // người chơi nhận tiền chuyển từ chủ phòng
              ADMIN_CANCEL_SESSION: "admin_cancel_session", // hủy phiên trò chơi

              EVENT_RECEIVE_REWARD_FIRST_DEPOSIT: "event_receive_reward_first_deposit", // nhận thưởng sự kiện nạp lần đầu
              EVENT_RECEIVE_REWARD_MILESTONE_DEPOSIT: "event_receive_reward_milestone_deposit", // nhận thưởng sự kiện nạp tuần
       };
       static GAME_NAME = GameConstant.GAME_NAME;
       static GAME_TYPE = GameConstant.GAME_TYPE;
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
                     values: Object.values(AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       type: {
              // kiểu giao động (cộng hoặc trừ)
              type: DataTypes.ENUM({
                     values: Object.values(AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       game_name: {
              type: DataTypes.ENUM(Object.values(AppUserBalanceFluctModel.GAME_NAME)),
              allowNull: true,
       },
       game_type: {
              type: DataTypes.ENUM(Object.values(AppUserBalanceFluctModel.GAME_TYPE)),
              allowNull: true,
       },
       room_code: { type: DataTypes.STRING, allowNull: true },
       session: { type: DataTypes.INTEGER, allowNull: true }, // session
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
                     values: Object.values(AppUserBalanceFluctModel.STATUS_ENUM),
              }),
              allowNull: false,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

AppUserBalanceFluctModel.init(Entity, {
       paranoid: true,
       tableName: AppUserBalanceFluctModel.TABLE_NAME,
       indexes: [
              { fields: ["admin_uid"] },
              { fields: ["admin_username"] },
              { fields: ["uid"] },
              { fields: ["username"] },
              { fields: ["game_name"] },
              { fields: ["game_type"] },
              { fields: ["note"] },
              { fields: ["room_code"] },
              { fields: ["session"] },
       ],
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AppUserBalanceFluctModel.scopes,
       sequelize,
});

AppUserBalanceFluctModel.createBalaceFluct = async (
       admin_uid = null,
       admin_username = null,
       uid = null,
       username = null,
       action_type = null,
       type = null,
       game_name = null,
       game_type = null,
       room_code = null,
       session = null,
       amount = null,
       before_balance = null,
       after_balance = null,
       note = "",
       status = AppUserBalanceFluctModel.STATUS_ENUM.SUCCESS,
) => {
       try {
              const createBalaceFluct = await AppUserBalanceFluctModel.create({
                     admin_uid,
                     admin_username,
                     uid,
                     username,
                     action_type,
                     type,
                     game_name,
                     game_type,
                     room_code,
                     session,
                     amount,
                     before_balance,
                     after_balance,
                     note,
                     status,
              });

              // hook event - lazy loading để tránh circular dependency
              try {
                     const EventService = require("@Services/event/event.service");
                     EventService.LogPlayerBetting(createBalaceFluct);
              } catch (error) {
                     console.log("EventService not available:", error.message);
              }

              return createBalaceFluct;
       } catch (e) {
              console.log(e);
       }
};

module.exports = {
       AppUserBalanceFluctModel,
};
