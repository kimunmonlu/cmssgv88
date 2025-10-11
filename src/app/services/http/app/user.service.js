const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = {
       GetUserInfo: async function (id) {
              const user = await AppUserModel.findOne({
                     where: { id },
                     attributes: { exclude: ["password", "role", "deletedAt"] },
              });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              return RESP_DATA.SUCCESS(user);
       },
       GetListUsers: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const total = await AppUserModel.count({
                     where: match,
                     distinct,
              });
              let getUsers = await AppUserModel.scope(assocScopes).findAll({
                     where: match,
                     offset: 0 + (page - 1) * limit,
                     limit,
                     order: [["id", sort]],
                     attributes,
                     distinct,
              });

              return RESP_DATA.SUCCESS({
                     result: getUsers,
                     page,
                     limit,
                     total,
              });
       },
       CheckValidNickname: async function (nickname) {
              const user = await AppUserModel.findOne({
                     where: { nickname },
                     attributes: ["id"],
              });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              return RESP_DATA.SUCCESS({});
       },
};
