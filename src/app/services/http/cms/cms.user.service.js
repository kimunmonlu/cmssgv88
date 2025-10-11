const ActionLocker = require("@Utils/actionLocker");
const env = require("@Env");
const PwdValidate = require("@Utils/string/password");
const { randomString } = require("@Utils/string/random");

const { CmsUserModel } = require("@Models/cms/user/user.model");
const { CmsUserPermissionModel } = require("@Models/cms/perms/permission.model");

module.exports = {
       GetListCmsUser: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     CmsUserModel.count({ where: match, distinct }), // Count query
                     CmsUserModel.scope(assocScopes).findAll({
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
       CreateCmsUser: async function (user) {
              // check exist account same username
              if (
                     await CmsUserModel.findOne({
                            where: { username: user.username },
                     })
              )
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                            TEXT_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                     );
              // check exist account same phone
              if (await CmsUserModel.findByPhoneNumber(user.phone))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                            TEXT_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                     );
              // check exist account same email
              if (await CmsUserModel.findByEmail(user.email))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                            TEXT_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                     );

              // đăng kí tài khoản
              user.account_type = CmsUserModel.ACCOUNT_TYPE_ENUM.MODER;
              user.avatar = 0;
              user.name = user.name.toUpperCase();
              user.username = user.username.toLowerCase();
              user.phone = user.phone || null;
              user.balance = 0;
              user.password = user.password;
              user.role = user.role;
              user.security_token = randomString(10);
              const userSaved = await CmsUserModel.create(user);
              await userSaved.reload();
              const userDocument = userSaved.toJSON();
              delete userDocument.password;
              delete userDocument.deletedAt;

              return RESP_DATA.SUCCESS(userDocument);
       },
       UpdateUserInfo: async function (user) {
              let assocScopes = [];
              const info = await CmsUserModel.scope(assocScopes).findOne({
                     where: { id: user.id },
                     attributes: { exclude: ["deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );

              if (user?.name) info.name = user.name;
              if (user?.username) {
                     if (info.username != user.username) {
                            const CheckDumplicate = await CmsUserModel.findByUsername(user.username);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                                   );
                            info.username = user.username;
                     }
              }
              if (user?.phone) {
                     if (info.phone != user.phone) {
                            const CheckDumplicate = await CmsUserModel.findByPhoneNumber(user.phone);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                                   );
                            info.phone = user.phone;
                     }
              }
              if (user?.email) {
                     if (info.email != user.email) {
                            const CheckDumplicate = await CmsUserModel.findByEmail(user.email);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                                   );
                            info.email = user.email;
                     }
              }
              if (user?.status && Object.values(CmsUserModel.STATUS_ENUM).indexOf(user.status) > -1)
                     info.status = user.status;

              if (user?.position) {
                     info.position = user.position;
              }

              await info.save();
              info.reload();

              // nếu blocked và user đang online thì kick authen
              if (user.status == CmsUserModel.STATUS_ENUM.BLOCKED) {
                     Object.values(MAIN_SOCKET.admins).forEach((member) => {
                            // phát hiện đang có người online cùng acc này
                            if (member.UID == info.id) {
                                   console.log(
                                          `[DEBUG] KICK ADMIN ${member.UID}:${member.username} because blocked by admin!`,
                                   );
                                   member.close();
                                   // xóa khỏi danh sách online
                                   MAIN_SOCKET.UTIL.removeFromListOnline(member, MAIN_SOCKET.admins);
                                   member.auth = false;
                                   if (member) delete member;
                                   clearInterval(member.pingInterval); // Dừng gửi ping khi client ngắt kết nối
                                   clearInterval(member.pongTimeout); // Dừng kiểm tra timeout
                            }
                     });
              }

              return RESP_DATA.SUCCESS(info);
       },
       UpdateUserPassword: async function (data) {
              const info = await CmsUserModel.findOne({
                     where: { id: data.id },
                     attributes: { include: ["password"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              info.password = data.password;
              await info.save();
              info.reload();
              return RESP_DATA.SUCCESS(info);
       },
       UpdateUserPermission: async function (data) {
              const info = await CmsUserModel.findOne({
                     where: { id: data.id },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );

              if (info.role == CmsUserModel.ROLE_ENUM.SUPER_ADMIN)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                            TEXT_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                            {
                                   error: "Không thể cập nhật quyền cho tài khoản super admin!",
                            },
                     );

              // xóa tất cả các quyền cũ
              await CmsUserPermissionModel.destroy({
                     where: { uid: data.id },
                     force: true,
              });

              await Promise.all(
                     data.permissions.map(async (permission) => {
                            await CmsUserPermissionModel.create({
                                   uid: info.id,
                                   position: permission,
                                   allow: true,
                            });
                     }),
              );

              return RESP_DATA.SUCCESS({
                     message: "Cập nhật quyền thành công!",
              });
       },
};
