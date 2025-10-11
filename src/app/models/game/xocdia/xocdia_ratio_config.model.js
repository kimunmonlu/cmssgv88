const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class GameXocdiaRatioConfigModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_xocdia_ratio_configs";
       static scopes = {};
}

const StructorEntity = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       room_code: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       session: { type: DataTypes.INTEGER, allowNull: false },

       fee: {
              type: DataTypes.DECIMAL(19, 2),
              allowNull: false,
              defaultValue: 0,
       },

       even: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("even"));
              },
              set: function (value) {
                     return this.setDataValue("even", JSON.stringify(value));
              },
              allowNull: false,
       },
       even_low: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("even_low"));
              },
              set: function (value) {
                     return this.setDataValue("even_low", JSON.stringify(value));
              },
              allowNull: false,
       },
       even_high: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("even_high"));
              },
              set: function (value) {
                     return this.setDataValue("even_high", JSON.stringify(value));
              },
              allowNull: false,
       },

       odd: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("odd"));
              },
              set: function (value) {
                     return this.setDataValue("odd", JSON.stringify(value));
              },
              allowNull: false,
       },
       odd_low: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("odd_low"));
              },
              set: function (value) {
                     return this.setDataValue("odd_low", JSON.stringify(value));
              },
              allowNull: false,
       },
       odd_high: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("odd_high"));
              },
              set: function (value) {
                     return this.setDataValue("odd_high", JSON.stringify(value));
              },
              allowNull: false,
       },

       red3: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("red3"));
              },
              set: function (value) {
                     return this.setDataValue("red3", JSON.stringify(value));
              },
              allowNull: false,
       },
       red4: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("red4"));
              },
              set: function (value) {
                     return this.setDataValue("red4", JSON.stringify(value));
              },
              allowNull: false,
       },
       white3: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("white3"));
              },
              set: function (value) {
                     return this.setDataValue("white3", JSON.stringify(value));
              },
              allowNull: false,
       },
       white4: {
              type: DataTypes.TEXT,
              get: function () {
                     return JSON.parse(this.getDataValue("white4"));
              },
              set: function (value) {
                     return this.setDataValue("white4", JSON.stringify(value));
              },
              allowNull: false,
       },

       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

const EXAMPLE_DATA_FIELD = {
       bet: 10,
       win: 9,
}; // đặt 10 ăn 9

GameXocdiaRatioConfigModel.init(StructorEntity, {
       paranoid: true,
       indexes: [{ fields: ["room_code"] }, { fields: ["session"] }],
       tableName: GameXocdiaRatioConfigModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameXocdiaRatioConfigModel.scopes,
       sequelize,
});

module.exports = {
       GameXocdiaRatioConfigModel,
};
