const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameApiContanst = require("@Utils/contanst/game_api");

class GameApiGameListModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_api_game_lists";

       static IS_MAINTERNACE = GameApiContanst.IS_MAINTERNACE;
       static GAME_TYPE = GameApiContanst.GAME_TYPE;
       static CURRENCY_ENUM = GameApiContanst.CURRENCY_ENUM;
       static STATUS_ENUM = GameApiContanst.STATUS_ENUM;
       static IS_HOT = GameApiContanst.IS_HOT;

       static scopes = {};
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       is_mainternance: {
              type: DataTypes.BOOLEAN,
              defaultValue: false,
       },
       product_type: { type: DataTypes.STRING, allowNull: false },
       product_code: { type: DataTypes.STRING, allowNull: false },
       game_type: {
              type: DataTypes.ENUM({
                     values: Object.values(GameApiGameListModel.GAME_TYPE),
              }),
              allowNull: false,
       },
       game_code: { type: DataTypes.STRING, allowNull: false },
       game_name: { type: DataTypes.STRING, allowNull: true },
       game_currency: {
              type: DataTypes.ENUM({
                     values: Object.values(GameApiGameListModel.CURRENCY_ENUM),
              }),
              allowNull: false,
       },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(GameApiGameListModel.STATUS_ENUM),
              }),
              allowNull: false,
              defaultValue: GameApiGameListModel.STATUS_ENUM.ACTIVATED,
       },
       game_icon: { type: DataTypes.STRING, allowNull: true },
       game_trial_support: { type: DataTypes.BOOLEAN, defaultValue: false },
       is_hot: {
              type: DataTypes.BOOLEAN,
              defaultValue: false,
       },
       play_count: { type: DataTypes.INTEGER, defaultValue: 0 },
       description: { type: DataTypes.STRING, allowNull: true },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameApiGameListModel.init(defineParams, {
       paranoid: true,
       indexes: [
              { unique: true, fields: ["product_type", "game_code"] },
              { fields: ["product_type"] },
              { fields: ["game_code"] },
              { fields: ["game_name"] },
              { fields: ["game_type"] },
              { fields: ["game_currency"] },
       ],
       tableName: GameApiGameListModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameApiGameListModel.scopes,
       sequelize,
});

GameApiGameListModel.getGame = async (product_type = null, game_code = null) => {
       if (!product_type || !game_code) return null;
       const cacheAction = {
              key: `game_api:get_game:${product_type}:${game_code}`,
              time: 15,
       };
       const getRedis = await REDIS.get(cacheAction.key);
       if (getRedis) return getRedis;
       const product = await GameApiGameListModel.findOne({
              where: { product_type, game_code },
       });
       REDIS.setex(cacheAction.key, cacheAction.time, product);
       return product;
};

module.exports = {
       GameApiGameListModel,
};
