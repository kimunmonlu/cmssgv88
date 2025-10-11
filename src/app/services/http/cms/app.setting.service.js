const { AppSettingModel } = require("@Models/setting/setting.model");

module.exports = {
       GetListAppSetting: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppSettingModel.count({ where: match, distinct }), // Count query
                     AppSettingModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       CreateAppSetting: async function (data) {
              let { key, value, description, tag, type } = data;
              key = key.trim();
              value = value.trim();
              key = key.toLowerCase();
              key = key.replace(/ /g, "_");

              const getSetting = await AppSettingModel.findOne({
                     where: { key },
              });
              if (getSetting)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                            "Cấu hình đã tồn tại!",
                            "Cấu hình đã tồn tại!",
                     );
              const setting = await AppSettingModel.create({ key, value, description, tag, type });
              return RESP_DATA.SUCCESS(setting, "Tạo cấu hình thành công!");
       },
       UpdateAppSetting: async function (data) {
              let { id, key, value, description, tag, type } = data;
              key = key.trim();
              value = value.trim();
              key = key.toLowerCase();
              key = key.replace(/ /g, "_");

              const getSetting = await AppSettingModel.findOne({
                     where: { id },
              });
              if (!getSetting)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                            "Cấu hình không tồn tại!",
                            "Cấu hình không tồn tại!",
                     );

              const sameSetting = await AppSettingModel.findOne({
                     where: { key },
              });
              // console.log(sameSetting.id);
              // console.log(id);
              if (!!sameSetting && sameSetting.id != id)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                            "Cấu hình có key này đã tồn tại!",
                            "Cấu hình có key này đã tồn tại!",
                     );

              getSetting.key = key;
              getSetting.value = value;
              getSetting.description = description;
              getSetting.tag = tag;
              getSetting.type = type;
              await getSetting.save();

              // Xóa cache
              REDIS.delete(`app_setting:get_config_from_db:${getSetting.key}`);

              return RESP_DATA.SUCCESS(getSetting, "Cập nhật cấu hình thành công!");
       },
       DeleteAppSetting: async function (data) {
              const { id } = data;

              const getSetting = await AppSettingModel.findOne({
                     where: { id },
              });
              if (!getSetting)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                            "Cấu hình không tồn tại!",
                            "Cấu hình không tồn tại!",
                     );
              await getSetting.destroy({ force: true });
              return RESP_DATA.SUCCESS(getSetting, "Xóa cấu hình thành công!");
       },
};
