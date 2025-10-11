/**
 * Mô tả:
 * khi người chơi trong phòng riêng
 * số dư của người chơi tất cả bằng 0, sử dụng số liệu tiền riêng cho mỗi phòng
 * chủ phòng được nhà điều hành trò chơi cấp cho một số tiền ban đầu
 * chủ phòng là người chia tiền xuống cho các người chơi
 * đảm bảo xuyên suốt các phiên trò chơi của phòng tiền không bị hao hụt hoặc mang ra số dư chính của người chơi
 * khi chủ phòng hết tiền, có thể được nhà điều hành trò chơi cấp thêm tiền
 */

const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameXocdiaPrivateRoomUserModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_private_room_user";

       static IS_OWNER = {
              TRUE: true,
              FALSE: false,
       };

       // static STATUS_ENUM = {
       //   ACTIVE: "active",
       //   PENDING: "pending",
       //   BLOCKED: "blocked",
       // };

       static scopes = {
              // withDealerInfo() {
              //   return {
              //     include: [
              //       {
              //         model: DealerStructor.DealerJoinModel,
              //         as: "dealer_info"
              //       }
              //     ]
              //   }
              // },
       };
}

const StructorEntity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       is_owner: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameXocdiaPrivateRoomUserModel.IS_OWNER.FALSE,
       },
       uid: { type: DataTypes.INTEGER, allowNull: true }, // id người chơi
       username: { type: DataTypes.STRING, allowNull: true }, // username
       before_balance: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       }, // số dư lúc đầu khi tham gia phòng
       balance: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       }, // số dư hiện tại

       /***
        * nếu là chủ phòng - tổng số tiền được nhà điều hành cung cấp (có thể được cung cấp thêm số tiền vào tài khoản cho chủ phòng ở giữa trò chơi)
        * nếu là người chơi - tổng số tiền được chủ phòng cung cấp (có thể được chủ phòng cung cấp thêm số tiền vào tài khoản cho người chơi ở giữa trò chơi)
        */
       total_balance_provided: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       /***
        * nếu là chủ phòng - tổng số tiền được chủ phòng cung cấp cho người chơi
        */
       total_balance_transfered: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       total_bet: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_win: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_lose: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       total_refurn: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       // tổng tiền tip cho dealer
       total_dealer_tip: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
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

GameXocdiaPrivateRoomUserModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["is_owner"] }, { fields: ["uid"] }, { fields: ["username"] }],
       tableName: GameXocdiaPrivateRoomUserModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaPrivateRoomUserModel.scopes,
       sequelize,
});

module.exports = {
       StructorEntity: StructorEntity,
       GameXocdiaPrivateRoomUserModel: GameXocdiaPrivateRoomUserModel,
};
