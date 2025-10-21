const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameApiContanst = require("@Utils/contanst/game_api");

class GameApiConfigModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_api_configs";

       static IS_MAINTERNACE = GameApiContanst.IS_MAINTERNACE;
       static scopes = {};
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       is_mainternance: {
              type: DataTypes.BOOLEAN,
              defaultValue: GameApiConfigModel.IS_MAINTERNACE.FALSE,
              defaultValue: false,
       },
       api_name: { type: DataTypes.STRING, allowNull: false },
       api_product: { type: DataTypes.STRING, allowNull: true },
       api_config: {
              type: DataTypes.TEXT,
              get: function () {
                     const value = this.getDataValue("api_config");
                     if (!value) return null;
                     try {
                            return JSON.parse(value);
                     } catch (e) {
                            return null;
                     }
              },
              set: function (value) {
                     return this.setDataValue("api_config", JSON.stringify(value));
              },
              allowNull: false,
       },
       description: { type: DataTypes.STRING, allowNull: true },
       logo: { type: DataTypes.STRING, allowNull: true },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameApiConfigModel.init(defineParams, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["api_name"],
              },
       ],
       tableName: GameApiConfigModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameApiConfigModel.scopes,
       sequelize,
});

GameApiConfigModel.getApiConfigByName = async (api_name = null) => {
       if (!api_name) return null;
       // const cacheAction = {
       //     key: `game_api:get_api_config:${api_name}`,
       //     time: 15
       // };
       // const getRedis = await REDIS.get(cacheAction.key);
       // if (getRedis) return getRedis;
       const api = await GameApiConfigModel.findOne({ where: { api_name } });
       REDIS.setex(cacheAction.key, cacheAction.time, api);
       return api;
};

GameApiConfigModel.getApiConfigByOperatorCode = async (operator_code = null) => {
       if (!operator_code) return null;
       const cacheAction = {
              key: `game_api:get_api_config_by_operator_code:${operator_code}`,
              time: 15,
       };
       // const getRedis = await REDIS.get(cacheAction.key);
       // if (getRedis) return getRedis;
       const api = await GameApiConfigModel.findAll({});
       for (const apiConfig of api) {
              if (Object.keys(apiConfig.api_config).includes("operator_code")) {
                     if (apiConfig.api_config.operator_code == operator_code) {
                            REDIS.setex(cacheAction.key, cacheAction.time, apiConfig.api_config);
                            return apiConfig.api_config;
                     } else {
                            continue;
                     }
              } else {
                     continue;
              }
       }
       return null;
};

module.exports = {
       GameApiConfigModel,
};
