const sequelize = require("@Databases/mysql");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = {
       ListUserBot: async (limit) => {
              const listUserBot = await AppUserModel.findAll({
                     where: { is_bot: AppUserModel.IS_BOT.TRUE },
                     limit,
                     order: sequelize.literal("RAND()"),
              });
              return listUserBot;
       },
};
