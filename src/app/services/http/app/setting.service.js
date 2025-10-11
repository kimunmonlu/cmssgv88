const { Op } = require("sequelize");
const { AppSettingModel } = require("@Models/setting/setting.model");

module.exports = {
       GetAppSetting: async (keys) => {
              const keysArray = keys.split(",").map((key) => key.trim());
              const settings = await AppSettingModel.findAll({
                     where: { key: { [Op.in]: keysArray } }
              });
              return RESP_DATA.SUCCESS(settings);
       },
};
