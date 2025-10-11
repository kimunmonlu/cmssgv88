const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class AppUserTelegramModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_user_telegrams";
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       uid: {
              type: DataTypes.INTEGER,
              allowNull: true,
       },
       user_id: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       name: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       username: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       language_code: {
              type: DataTypes.STRING,
              allowNull: true,
       },
       phone_number: {
              type: DataTypes.STRING,
              allowNull: true,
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

AppUserTelegramModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["user_id"],
              },
              {
                     unique: true,
                     fields: ["phone_number"],
              },
       ],
       tableName: AppUserTelegramModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

module.exports = {
       AppUserTelegramModel,
};
