const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameApiContanst = require("@Utils/contanst/game_api");

class GameApiProductListModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_api_product_lists";

       static STATUS_ENUM = GameApiContanst.STATUS_ENUM;
       static CURRENCY_ENUM = GameApiContanst.CURRENCY_ENUM;
       static scopes = {};
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       product_api: { type: DataTypes.STRING, allowNull: false }, // API_1
       product_name: { type: DataTypes.STRING, allowNull: false }, // provider SBO
       product_code: { type: DataTypes.STRING, allowNull: false }, // SBO,
       product_type: { type: DataTypes.STRING, allowNull: false }, // "product_code": 1012,
       product_mode: {
              type: DataTypes.INTEGER,
              allowNull: false,
              defaultValue: 1,
       },
       product_currency: {
              type: DataTypes.ENUM({
                     values: Object.values(GameApiProductListModel.CURRENCY_ENUM),
              }),
              allowNull: false,
       }, // currency VND or VND2
       description: { type: DataTypes.STRING, allowNull: true },
       logo: { type: DataTypes.STRING, allowNull: true },
       thumbnail: { type: DataTypes.STRING, allowNull: true },
       icon: { type: DataTypes.STRING, allowNull: true },
       status: {
              type: DataTypes.ENUM({
                     values: Object.values(GameApiProductListModel.STATUS_ENUM),
              }),
              allowNull: false,
              defaultValue: GameApiProductListModel.STATUS_ENUM.ACTIVATED,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameApiProductListModel.init(defineParams, {
       paranoid: true,
       indexes: [
              { unique: true, fields: ["product_api", "product_type"] },
              { fields: ["product_type"] },
              { fields: ["product_code"] },
              { fields: ["product_name"] },
              { fields: ["product_currency"] },
       ],
       tableName: GameApiProductListModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameApiProductListModel.scopes,
       sequelize,
});

GameApiProductListModel.getProductByCode = async (product_code = null) => {
       if (!product_code) return null;
       const cacheAction = {
              key: `game_api:get_product_by_code:${product_code}`,
              time: 15,
       };
       const getRedis = await REDIS.get(cacheAction.key);
       if (getRedis) return getRedis;
       const product = await GameApiProductListModel.findOne({
              where: { product_code },
       });
       REDIS.setex(cacheAction.key, cacheAction.time, product);
       return product;
};

GameApiProductListModel.getProductByType = async (product_type = null) => {
       if (!product_type) return null;
       const cacheAction = {
              key: `game_api:get_product_by_type:${product_type}`,
              time: 15,
       };
       const getRedis = await REDIS.get(cacheAction.key);
       if (getRedis) return getRedis;
       const product = await GameApiProductListModel.findOne({
              where: { product_type },
       });
       REDIS.setex(cacheAction.key, cacheAction.time, product);
       return product;
};

GameApiProductListModel.getAllProductCode = async (match = {}) => {
       if (!match) return null;
       const cacheAction = {
              key: `game_api:get_all_product_code`,
              time: 15,
       };
       const getRedis = await REDIS.get(cacheAction.key);
       if (getRedis) return getRedis;
       let listProduct = await GameApiProductListModel.findAll({
              attributes: ["product_code"],
              group: ["product_code"],
              where: match,
       });
       listProduct = listProduct.map((product) => product.product_code);
       REDIS.setex(redisKey, 60, listProduct);
       return listProduct;
};

module.exports = {
       GameApiProductListModel,
};
