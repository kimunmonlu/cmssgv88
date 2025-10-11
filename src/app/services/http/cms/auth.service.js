const JwtToken = require("@Utils/jwt");
const PwdValidate = require("@Utils/string/password");
// const { randomString } = require("@Utils/string/random");
const { CmsUserModel } = require("@Models/cms/user/user.model");

module.exports = {
       CheckToken: async function (token) {
              const payload = JwtToken.VerifyToken(token);
              if (!payload)
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);

              let assocScopes = ["withPermissions"];
              const user = await CmsUserModel.scope(assocScopes).findOne({
                     where: { id: payload.id },
              });
              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              if (payload.security_token != user.security_token)
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              const userDocument = user.toJSON();
              delete userDocument.password, delete userDocument.deletedAt;

              return RESP_DATA.SUCCESS(userDocument);
       },
       // CreateUser: async function (user) {
       //     // check exist account same username
       //     if (await CmsUserModel.findByUsername(user.username)) return RESP_DATA.ERROR(
       //         CODE_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
       //         TEXT_ENUM.ERROR_AUTH_MESSAGE.UsernameExists
       //     );
       //     // check exist account same phone
       //     if (await CmsUserModel.findByPhoneNumber(user.phone)) return RESP_DATA.ERROR(
       //         CODE_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
       //         TEXT_ENUM.ERROR_AUTH_MESSAGE.PhoneExists
       //     );
       //     // check exist account same email
       //     if (await CmsUserModel.findByEmail(user.email)) return RESP_DATA.ERROR(
       //         CODE_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
       //         TEXT_ENUM.ERROR_AUTH_MESSAGE.EmailExists
       //     );

       //     // đăng kí tài khoản
       //     user.name = user.name;
       //     user.username = user.username;
       //     user.phone = user.phone;
       //     user.balance = 0;
       //     user.password = user.password;
       //     const defaultUserRole = await AppRoleService.getRoleSetForNewUser();
       //     user.role = defaultUserRole.id;
       //     user.security_token = randomString(10);
       //     const userSaved = await CmsUserModel.create(user);
       //     await userSaved.reload();
       //     const userDocument = userSaved.toJSON();
       //     userDocument.verify = JSON.parse(userDocument.verify);
       //     delete userDocument.password;
       //     delete userDocument.deletedAt;

       //     return RESP_DATA.SUCCESS({
       //         user: userDocument,
       //         access_token: await JwtToken.CreateToken(userDocument),
       //         refresh_token: await JwtToken.CreateRefreshToken(userDocument)
       //     });
       // },
       LoginWithAccount: async function (username, password) {
              let assocScopes = ["withPermissions"];
              const user = await CmsUserModel.scope(assocScopes).findOne({
                     where: { username },
              });

              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL);

              if (!PwdValidate.validatePassword(password, user.password))
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL);

              const userDocument = user.toJSON();
              delete userDocument.password;
              const payload = {
                     id: userDocument.id,
                     username: userDocument.username,
                     name: userDocument.name,
                     role: userDocument.role,
                     security_token: userDocument.security_token,
              };

              return RESP_DATA.SUCCESS({
                     user: userDocument,
                     access_token: await JwtToken.CreateToken(payload),
                     refresh_token: await JwtToken.CreateRefreshToken(userDocument),
              });
       },
       ChangePassword: async function (id, password, new_password) {
              const user = await CmsUserModel.findOne({ where: { id } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              if (!PwdValidate.validatePassword(password, user.password))
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, "Mật khẩu cũ không chính xác!");
              if (PwdValidate.validatePassword(new_password, user.password))
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, "Mật khẩu mới phải khác mật khẩu cũ!");
              user.password = new_password;
              await user.save();
              const userDocument = user.toJSON();
              delete userDocument.password;

              const payload = {
                     id: userDocument.id,
                     username: userDocument.username,
                     name: userDocument.name,
                     role: userDocument.role,
                     security_token: userDocument.security_token,
              };

              return RESP_DATA.SUCCESS({
                     user: userDocument,
                     access_token: await JwtToken.CreateToken(payload),
                     refresh_token: await JwtToken.CreateRefreshToken(payload),
              });
       },
       GetUserInfo: async function (id) {
              const user = await CmsUserModel.findOne({ where: { id } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              return RESP_DATA.SUCCESS(user);
       },
       SaveOnlineStatus: async (UID = null, status = false) => {
              if (!UID) return;
              try {
                     const update = await CmsUserModel.update({ is_online: status }, { where: { id: UID } });
                     return update;
              } catch (e) {
                     console.log(e);
              }
       },
       SetOnlineStatusCmsUserSystem: async function () {
              // user online
              CmsUserModel.update(
                     { is_online: false },
                     {
                            where: { is_online: CmsUserModel.IS_ONLINE.FALSE },
                     },
              );
       },
       UpdateUserIP: async function (id, ip) {
              const user = await CmsUserModel.findOne({ where: { id } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              user.ip = ip;
              await user.save();
              return RESP_DATA.SUCCESS(user);
       },
};
