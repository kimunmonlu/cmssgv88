const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const AppSettingConstant = require("@Utils/contanst/setting/app_setting");

class AppSettingModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "app_settings";
       static TAG_ENUM = AppSettingConstant.TAG_ENUM; // tag phân biệt cấu hình cho phần nào
       static TYPE_ENUM = AppSettingConstant.TYPE_ENUM; // loại giá trị (string, number, boolean, object) phân biệt cấu hình cho phần nào
}

const Entity = {
       id: {
              type: DataTypes.INTEGER,
              primaryKey: true,
              autoIncrement: true,
       },
       tag: {
              type: DataTypes.ENUM({
                     values: Object.values(AppSettingModel.TAG_ENUM),
              }),
              allowNull: true,
       },
       type: {
              type: DataTypes.ENUM({
                     values: Object.values(AppSettingModel.TYPE_ENUM),
              }),
              allowNull: true,
              defaultValue: AppSettingModel.TYPE_ENUM.STRING,
       },
       key: {
              type: DataTypes.STRING,
              allowNull: false,
       },
       value: {
              type: DataTypes.TEXT,
              allowNull: true,
       },
       description: {
              type: DataTypes.TEXT,
              allowNull: true,
       },
};

AppSettingModel.init(Entity, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["key"],
              },
       ],
       tableName: AppSettingModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       sequelize,
});

AppSettingModel.getConfigFromDB = async (key) => {
       if (!key) return null;
       const cacheAction = {
              key: `app_setting:get_config_from_db:${key}`,
              time: 1,
       };
       const getRedis = await REDIS.get(cacheAction.key);
       if (getRedis) return getRedis;

       try {
              const config = await AppSettingModel.findOne({ where: { key } });
              REDIS.setex(cacheAction.key, cacheAction.time, config);
              return config;
       } catch (e) {
              console.log(e);
              return null;
       }
};

module.exports = {
       AppSettingModel,
};
