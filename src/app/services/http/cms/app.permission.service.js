const PermissionConfig = require("@Configs/perms/user.json");
const { AppRoleListModel } = require("@Models/app/role/role_list.model");
const { AppRolePermissionModel } = require("@Models/app/role/role_permission.model");

module.exports = {
       GetListPermSystem: async function () {
              return RESP_DATA.SUCCESS(PermissionConfig);
       },
       GetListGroups: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const total = await AppRoleListModel.count({
                     where: match,
                     distinct,
              });
              let data = await AppRoleListModel.scope(assocScopes).findAll({
                     where: match,
                     offset: 0 + (page - 1) * limit,
                     limit,
                     order: [["id", sort]],
                     attributes,
                     distinct,
              });

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       GetGroupInfo: async function (id) {
              let assocScopes = ["withPermissionAllow"];
              const info = await AppRoleListModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["deletedAt"] },
              });
              if (!info)
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_CODES.AccountNotFound,
                                          TEXT_ENUM.ERROR_CODES.AccountNotFound,
                                   ),
                            );
              return RESP_DATA.SUCCESS(info);
       },
       GetListPermissions: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const total = await AppRolePermissionModel.count({
                     where: match,
                     distinct,
              });
              let data = await AppRolePermissionModel.scope(assocScopes).findAll({
                     where: match,
                     offset: 0 + (page - 1) * limit,
                     limit,
                     order: [["id", sort]],
                     attributes,
                     distinct,
              });

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       GetPermissionInfo: async function (id) {
              let assocScopes = [];
              const info = await AppRolePermissionModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["deletedAt"] },
              });
              if (!info)
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_CODES.AccountNotFound,
                                          TEXT_ENUM.ERROR_CODES.AccountNotFound,
                                   ),
                            );
              return RESP_DATA.SUCCESS(info);
       },
};
