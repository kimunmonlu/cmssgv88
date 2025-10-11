const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
// const UserMod = require("@Models/User/User");
const GameConstant = require("@Utils/contanst/game");

class DealerBalanceFluctModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "dealear_balance_fluctuations";

       static TRANSACTION_ACTION_TYPE_ENUM = {
              PLUS: "plus", // cộng
              MINUS: "minus", // trừ
              BALANCE: "balance", // không giao động
       };
       static STATUS_ENUM = {
              SUCCESS: "success", // thành công
              PENDINg: "pending", // đang xử lý
              REJECT: "reject", // bị từ chối
              ERROR: "error", // bị lỗi
       };
       static TRANSACTION_TYPE_ENUM = {
              PAYMENT_DEPOSIT: "payment_deposit", // nạp tiền vào
              PAYMENT_WITHDRAW: "payment_withdraw", // rút tiền ra
              PAYMENT_WITHDRAW_REJECT: "payment_withdraw_reject", // từ chối rút tiền

              CUSTOMER_TIPS: "customer_tips", // khách hàng típ tiền boa

              ADMIN_ADD_BALANCE: "admin_add_balance", // admin cộng tiền
              ADMIN_SUB_BALANCE: "admin_sub_balance", // admin trừ tiền
       };
       static GAME_NAME = GameConstant.GAME_NAME;
       static GAME_TYPE = GameConstant.GAME_TYPE;
       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       admin_uid: { type: DataTypes.INTEGER, allowNull: true }, // uid của admin
       admin_username: { type: DataTypes.STRING, allowNull: true }, // tên admin
       uid: { type: DataTypes.INTEGER, allowNull: false }, // uid của đối tác
       username: { type: DataTypes.STRING, allowNull: false }, // tên đối tác
       action_type: {
              // kiểu giao dịch
              type: DataTypes.ENUM({
                     values: Object.values(DealerBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       type: {
              // kiểu giao động (cộng hoặc trừ)
              type: DataTypes.ENUM({
                     values: Object.values(DealerBalanceFluctModel.TRANSACTION_TYPE_ENUM),
              }),
              allowNull: false,
       },
       game_name: {
              type: DataTypes.ENUM(Object.values(DealerBalanceFluctModel.GAME_NAME)),
              allowNull: true,
       },
       game_type: {
              type: DataTypes.ENUM(Object.values(DealerBalanceFluctModel.GAME_TYPE)),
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
                     values: Object.values(DealerBalanceFluctModel.STATUS_ENUM),
              }),
              allowNull: false,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

DealerBalanceFluctModel.init(StructorEntity, {
       paranoid: true,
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
       tableName: DealerBalanceFluctModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: DealerBalanceFluctModel.scopes,
       sequelize,
});

// const createBalaceFluct = async (uid = null, action = null, type = null, amount = null, depositBalance = null, withdrawBalance = null, note = "") => {
//     try {
//         if (uid == null || action == null || type == null || amount == null || depositBalance == null || withdrawBalance == null) {
//             console.log("Error create BalanceFluct: Missing parameter");
//             return;
//         }
//         return await DealerBalanceFluctModel.create({
//             uid, action, type, amount, depositBalance, withdrawBalance, note
//         });
//     } catch (e) {
//         console.log(e);
// }

DealerBalanceFluctModel.createBalaceFluct = async (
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
       status = DealerBalanceFluctModel.STATUS_ENUM.SUCCESS,
) => {
       try {
              return await DealerBalanceFluctModel.create({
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
       } catch (e) {
              console.log(e);
       }
};

module.exports = {
       DealerBalanceFluctEntitys: StructorEntity,
       DealerBalanceFluctModel: DealerBalanceFluctModel,
       // createBalaceFluct
};
