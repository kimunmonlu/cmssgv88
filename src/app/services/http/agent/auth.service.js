const JwtToken = require("@Utils/jwt");
const PwdValidate = require("@Utils/string/password");
const { AgentUserModel } = require("@Models/agent/user/user.model");

module.exports = {
       CheckToken: async function (token) {
              const payload = JwtToken.VerifyToken(token);
              if (!payload)
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              let assocScopes = [];
              const user = await AgentUserModel.scope(assocScopes).findOne({
                     where: { id: payload.id },
              });
              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              if (payload.security_token != user.security_token)
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              if (user.status == AgentUserModel.STATUS_ENUM.BLOCKED)
                     return RESP_DATA.ERROR(403, TEXT_ENUM.ERROR_AUTH.BLOCKED_ACCOUNT);
              const userDocument = user.toJSON();
              delete userDocument.password, delete userDocument.deletedAt;

              return RESP_DATA.SUCCESS(userDocument);
       },
       LoginWithAccount: async function (username, password) {
              let assocScopes = [];
              const user = await AgentUserModel.scope(assocScopes).findOne({
                     where: { username },
              });

              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL);

              if (!PwdValidate.validatePassword(password, user.password))
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL);

              if (user.status == AgentUserModel.STATUS_ENUM.BLOCKED)
                     return RESP_DATA.ERROR(403, TEXT_ENUM.ERROR_AUTH.BLOCKED_ACCOUNT);

              const userDocument = user.toJSON();
              delete userDocument.password;
              module.exports.UpdateLastLoginTime(userDocument.id);

              return RESP_DATA.SUCCESS({
                     user: userDocument,
                     access_token: await JwtToken.CreateToken(userDocument),
                     refresh_token: await JwtToken.CreateRefreshToken(userDocument),
              });
       },
       UpdateLastLoginTime: async function (id) {
              const user = await AgentUserModel.findOne({ where: { id } });
              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_CODES.AccountNotFound, TEXT_ENUM.ERROR_CODES.AccountNotFound);
              user.last_login_time = OS_TIME();
              await user.save();
              return RESP_DATA.SUCCESS(user);
       },
       SaveOnlineStatus: async (UID = null, status = false) => {
              if (!UID) return;
              try {
                     const update = await AgentUserModel.update({ is_online: status }, { where: { id: UID } });
                     return update;
              } catch (e) {
                     console.log(e);
              }
       },
       GetUserInfo: async function (id) {
              let assocScopes = [];
              const info = await AgentUserModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["password", "deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              return RESP_DATA.SUCCESS(info);
       },
       UpdateUserIP: async function (id, ip) {
              const user = await AgentUserModel.findOne({ where: { id } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              user.ip = ip;
              await user.save();
              return RESP_DATA.SUCCESS(user);
       },
       ChangePassword: async function (id, password, new_password) {
              const user = await AgentUserModel.findOne({ where: { id } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              if (!PwdValidate.validatePassword(password, user.password))
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, "Mật khẩu cũ không chính xác!");
              if (PwdValidate.validatePassword(new_password, user.password))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH.LOGIN_FAIL,
                            // TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL
                            "Mật khẩu mới phải khác mật khẩu cũ!",
                     );

              user.password = new_password;
              await user.save();
              const userDocument = user.toJSON();
              delete userDocument.password;

              return RESP_DATA.SUCCESS({
                     user: userDocument,
                     access_token: await JwtToken.CreateToken(userDocument),
                     refresh_token: await JwtToken.CreateRefreshToken(userDocument),
              });
       },
};
