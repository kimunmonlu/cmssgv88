const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AgentConfigModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "agent_configs";

       static scopes = {};
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       percent_game_system: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment:
                     "Phần trăm hoa hồng của các trò chơi hệ thống, xóc đĩa, tàu xỉu tính bằng hoa hồng trên lệnh thắng",
       },
       percent_game_api: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment:
                     "Phần trăm thầu của các trò chơi api (không tính xổ số và thể thao) tính bằng % thầu thắng thua của người chơi",
       },
       percent_game_lottery: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment:
                     "Phần trăm thầu của các trò chơi xổ số (tính chung cho game hệ thống và api) tính bằng % thầu thắng thua của người chơi",
       },
       percent_game_sport: {
              type: DataTypes.DECIMAL(19, 2),
              defaultValue: 0,
              allowNull: false,
              comment:
                     "Phần trăm thầu của các trò chơi thể thao (tính chung cho game hệ thống và api) tính bằng % thầu thắng thua của người chơi",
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

AgentConfigModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["uid"],
              },
       ],
       tableName: AgentConfigModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: AgentConfigModel.scopes,
       sequelize,
});

AgentConfigModel.findByUID = async (uid) => {
       const user = await AgentConfigModel.findOne({ where: { uid } });
       return !!user ? user : null;
};

module.exports = {
       AgentConfigModel,
       AppConfigEnties: Entity,
};
