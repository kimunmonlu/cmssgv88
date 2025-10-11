const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameSicboContractorRoomModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_sicbo_contractor_room";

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
       session: { type: DataTypes.INTEGER, allowNull: false },
       uid: {
              type: DataTypes.INTEGER,
              allowNull: true,
       },
       username: { type: DataTypes.STRING, allowNull: true },
       before_balance: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },
       after_balance: {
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

GameSicboContractorRoomModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["session"] }],
       tableName: GameSicboContractorRoomModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameSicboContractorRoomModel.scopes,
       sequelize,
});

module.exports = {
       DealerJoinEnties: StructorEntity,
       GameSicboContractorRoomModel: GameSicboContractorRoomModel,
};
