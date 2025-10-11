const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");

module.exports = {
       GetListMessage: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppUserInboxModel.count({ where: match, distinct }), // Count query
                     AppUserInboxModel.scope(assocScopes).findAll({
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
       GetMessageInfo: async function (id) {
              const message = await AppUserInboxModel.findOne({
                     where: { id },
              });
              if (!message) return RESP_DATA.ERROR(404, "Tin nhắn không tồn tại!");

              return RESP_DATA.SUCCESS({
                     message: message,
              });
       },
       CreateMessage: async function (admin, data) {
              const user = await AppUserModel.findOne({
                     where: { id: data.uid },
              });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );

              const message = await AppUserInboxModel.create({
                     admin_uid: admin.id,
                     admin_username: admin.username,
                     from_uid: null,
                     from_username: "Admin: " + admin.username,
                     to_uid: user.id,
                     to_username: user.username,
                     title: data.title,
                     content: data.content,
                     type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
              });

              return RESP_DATA.SUCCESS({
                     message: message,
              });
       },
       UpdateMessage: async function (admin, data) {
              return RESP_DATA.SUCCESS(info);
       },
       DeleteMessage: async function (admin, data) {
              const message = await AppUserInboxModel.findOne({
                     where: { id: data.id },
              });
              if (!message) return RESP_DATA.ERROR(404, "Tin nhắn không tồn tại!");

              await message.destroy({ force: true });

              return RESP_DATA.SUCCESS(null, "Xóa tin nhắn thành công!");
       },
};
