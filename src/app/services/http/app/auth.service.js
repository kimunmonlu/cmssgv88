const { Op } = require("sequelize");
const ActionLocker = require("@Utils/actionLocker");
const env = require("@Env");
const JwtToken = require("@Utils/jwt");
const PwdValidate = require("@Utils/string/password");
const { randomString } = require("@Utils/string/random");
const { AppUserModel } = require("@Models/app/user/user.model");
const AppRoleService = require("@Services/http/app/role.service");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");
const { createLoginLog } = require("@Services/log_login/log_login.service");

module.exports = {
       CheckToken: async function (token) {
              const payload = JwtToken.VerifyToken(token);
              if (!payload)
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              let assocScopes = ["withRole"];
              const user = await AppUserModel.scope(assocScopes).findOne({
                     where: { id: payload.id },
              });
              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              if (payload.security_token != user.security_token)
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID);
              if (user.status == AppUserModel.STATUS_ENUM.BLOCKED)
                     return RESP_DATA.ERROR(403, TEXT_ENUM.ERROR_AUTH.BLOCKED_ACCOUNT);
              const userDocument = user.toJSON();
              delete userDocument.password, delete userDocument.deletedAt;

              return RESP_DATA.SUCCESS(userDocument);
       },
       CreateUser: async function (user) {
              // check exist account same username
              if (await AppUserModel.findByUsername(user.username))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                            TEXT_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                     );
              // check exist account same phone
              // if (await AppUserModel.findByPhoneNumber(user.phone)) return RESP_DATA.ERROR(
              //     CODE_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
              //     TEXT_ENUM.ERROR_AUTH_MESSAGE.PhoneExists
              // );
              // check exist account same email
              // if (await AppUserModel.findByEmail(user.email)) return RESP_DATA.ERROR(
              //     CODE_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
              //     TEXT_ENUM.ERROR_AUTH_MESSAGE.EmailExists
              // );

              if (user.ref_code !== null) {
                     const agentUser = await AgentUserModel.findOne({
                            where: { referral_code: user.ref_code },
                     });
                     if (!agentUser)
                            return RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_AUTH_MESSAGE.InvalidRefcode,
                                   TEXT_ENUM.ERROR_AUTH_MESSAGE.InvalidRefcode,
                            );
                     if (agentUser.status !== AgentUserModel.STATUS_ENUM.ACTIVE)
                            return RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_AUTH_MESSAGE.BLOCKED_ACCOUNT,
                                   TEXT_ENUM.ERROR_AUTH_MESSAGE.BLOCKED_ACCOUNT,
                            );
                     user.referral_uid = agentUser.id;
              }

              // đăng kí tài khoản
              user.account_type = AppUserModel.ACCOUNT_TYPE_ENUM.CUSTOMER;
              user.avatar = 0;
              user.name = user.name.toUpperCase();
              user.username = user.username.toLowerCase();
              user.phone = user.phone || null;
              user.balance = 0;
              user.password = user.password;
              const defaultUserRole = await AppRoleService.getRoleSetForNewUser();
              user.role = defaultUserRole.id;
              user.security_token = randomString(10);
              const userSaved = await AppUserModel.create(user);
              await userSaved.reload();
              const userDocument = userSaved.toJSON();
              userDocument.verify = JSON.parse(userDocument.verify);
              delete userDocument.password;
              delete userDocument.deletedAt;

              let content = `Chào mừng bạn đến với TGV88.VIN !\n`;
              content += `CAM KẾT - CHƠI THẬT - RÚT THẬT .\n`;
              content += `Chúc bạn có những giây phút thư giãn và vui vẻ .\n`;
              content += `Hãy luôn theo giõi và cập nhật tin tức khuyến mãi mới nhất tại: TGV88.VIN`;
              content += `\n\n* Hãy liên hệ đặt phòng chơi riêng để có không gian riêng tư với bạn bè :\n`;


              // tạo tin nhắn chào mừng
              AppUserInboxModel.create({
                     type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
                     from_username: "Hệ Thống",
                     to_uid: userSaved.id,
                     to_username: userSaved.username,
                     title: `Chào mừng bạn đến với TGV88.VIN`,
                     content: content,
                     is_welcome: true,
              });

              return RESP_DATA.SUCCESS({
                     user: userDocument,
                     access_token: await JwtToken.CreateToken(userDocument),
                     refresh_token: await JwtToken.CreateRefreshToken(userDocument),
              });
       },
       LoginWithAccount: async function (username, password,req=null) {
              let assocScopes = ["withRole"];
              const user = await AppUserModel.scope(assocScopes).findOne({
                     where: { username },
              });

              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL);

              if (!PwdValidate.validatePassword(password, user.password))
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.LOGIN_FAIL, TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL);

              if (user.status == AppUserModel.STATUS_ENUM.BLOCKED)
                     return RESP_DATA.ERROR(403, TEXT_ENUM.ERROR_AUTH.BLOCKED_ACCOUNT);

              const userDocument = user.toJSON();
              delete userDocument.password;
              module.exports.UpdateLastLoginTime(userDocument.id);
              await createLoginLog(userDocument.id, req);

              return RESP_DATA.SUCCESS({
                     user: userDocument,
                     access_token: await JwtToken.CreateToken(userDocument),
                     refresh_token: await JwtToken.CreateRefreshToken(userDocument),
              });
       },
       UpdateUserNickname: async function (socket, nickname = null) {
              const lockAction = {
                     key: `app:user:set_nickname:${socket.UID}`,
                     time: 1000, // ms
              };

              const actionHandle = await ActionLocker.lockAndRun(lockAction.key, async () => {
                     const user = await AppUserModel.findOne({
                            where: { id: socket.UID },
                            attributes: {
                                   exclude: [
                                          "password",
                                          "role",
                                          "deletedAt",
                                          "is_bot",
                                          "is_online",
                                          "ip",
                                          "security_token",
                                   ],
                            },
                     });
                     if (!user)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tài khoản không tồn tại!",
                                          },
                                   }),
                            );

                     if (user.nickname !== null)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Bạn đã cập nhật tên nhân vật rồi!",
                                          },
                                   }),
                            );

                     if (user.username == nickname)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tên nhân vật không được trùng với tên đăng nhập!",
                                          },
                                   }),
                            );

                     const checkOrtherSameNickname = await AppUserModel.findOne({
                            where: {
                                   nickname,
                                   id: { [Op.ne]: socket.UID },
                            },
                     });
                     if (checkOrtherSameNickname)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tên nhân vật đã được sử dụng!",
                                          },
                                   }),
                            );

                     const checkOrtherSameUsername = await AppUserModel.findOne({
                            where: {
                                   username: nickname,
                                   id: { [Op.ne]: socket.UID },
                            },
                     });
                     if (checkOrtherSameUsername)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tên nhân vật đã được sử dụng!",
                                          },
                                   }),
                            );

                     user.nickname = nickname.toLowerCase();
                     await user.save();
                     socket.nickname = user.nickname;

                     socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: "Cập nhật thành công!",
                                   },
                            }),
                     );

                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                   set_nickname: true,
                                   user: user.toJSON(),
                            }),
                     );
              });

              if (!actionHandle)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn thao tác quá nhanh!",
                                   },
                            }),
                     );
       },
       UpdateUserAvatar: async function (socket, avatar = null) {
              const user = await AppUserModel.findOne({
                     where: { id: socket.UID },
              });
              if (!user)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Tài khoản không tồn tại!",
                                   },
                            }),
                     );
              user.avatar = avatar;
              await user.save();
              socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "success",
                                   message: "Cập nhật avatar thành công!",
                            },
                     }),
              );
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                            set_avatar: true,
                            user: {
                                   avatar: user.avatar,
                            },
                     }),
              );
       },
       SaveOnlineStatus: async (UID = null, status = false) => {
              if (!UID) return;
              try {
                     const update = await AppUserModel.update({ is_online: status }, { where: { id: UID } });
                     return update;
              } catch (e) {
                     console.log(e);
              }
       },
       SetOnlineStatusPayerSystem: async function () {
              // bot luôn online
              AppUserModel.update(
                     { is_online: true },
                     {
                            where: { is_bot: AppUserModel.IS_BOT.TRUE },
                     },
              );
              // user online
              AppUserModel.update(
                     { is_online: false },
                     {
                            where: { is_bot: AppUserModel.IS_BOT.FALSE },
                     },
              );
       },
       GetUserInfo: async function (id) {
              let assocScopes = ["withRole"];
              const info = await AppUserModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["password", "role", "deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              return RESP_DATA.SUCCESS(info);
       },
       UpdateUserIP: async function (id, ip) {
              const user = await AppUserModel.findOne({ where: { id } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              user.ip = ip;
              await user.save();
              return RESP_DATA.SUCCESS(user);
       },
       UpdateLastLoginTime: async function (id) {
              const user = await AppUserModel.findOne({ where: { id } });
              if (!user) return RESP_DATA.ERROR(CODE_ENUM.ERROR_CODES.AccountNotFound, TEXT_ENUM.ERROR_CODES.AccountNotFound);
              user.last_login_time = OS_TIME();
              await user.save();
              return RESP_DATA.SUCCESS(user);
       },
       ChangePassword: async function (id, password, new_password, otp) {
              const user = await AppUserModel.findOne({ where: { id } });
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

              const cacheAction = {
                     key: `app:user:security:get_otp:change_password:${user.id}`,
              };
              const oldOtpCode = await REDIS.get(cacheAction.key);
              if (!oldOtpCode) return RESP_DATA.ERROR(403, "Mã OTP không tồn tại!");

              if (oldOtpCode.code != otp) return RESP_DATA.ERROR(403, "Mã OTP không chính xác!");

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
       GetOtpWithAccount: async function (username) {
              const user = await AppUserModel.findOne({ where: { username } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              if (user.verify == AppUserModel.VERIFY_ENUM.FALSE || user.phone == null || user.telegram_id == null)
                     return RESP_DATA.ERROR(403, "Tài khoản này chưa được xác thực!");

              const lockAction = {
                     key: `app:user:auth:get_otp:forgot_password:${user.id}`,
                     time: 5000, // ms
              };

              const actionHandle = await ActionLocker.lockAndRun(
                     lockAction.key,
                     async () => {
                            const cacheAction = {
                                   key: `app:user:auth:get_otp:forgot_password:${user.id}`,
                                   time: 300,
                            };
                            const oldOtpCode = await REDIS.get(cacheAction.key);
                            if (oldOtpCode) return RESP_DATA.SUCCESS(200, "Mã OTP đã được gửi!");

                            const newOtpCode = UTIL.getRandomInt(10000, 99999);
                            await REDIS.setex(cacheAction.key, cacheAction.time, { code: newOtpCode });

                            TELEGRAM_BOT.sendMessage(
                                   user.telegram_id,
                                   `*MÃ OTP CỦA BẠN LÀ*: *${newOtpCode}*.\n*Lưu ý: Mã OTP chỉ có hiệu lực trong 5 phút.*`,
                                   {
                                          parse_mode: "markdown",
                                          reply_markup: {
                                                 remove_keyboard: true,
                                          },
                                   },
                            );
                     },
                     lockAction.time,
                     false,
              ); // Lock 300ms

              if (!actionHandle) return RESP_DATA.ERROR(500, "Bạn thao tác quá nhanh!");
              return RESP_DATA.SUCCESS(200, "Mã OTP đã được gửi!");
       },
       RecoverPassword: async function (username, otp, password) {
              const user = await AppUserModel.findOne({ where: { username } });
              if (!user)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              if (user.verify == AppUserModel.VERIFY_ENUM.FALSE || user.phone == null || user.telegram_id == null)
                     return RESP_DATA.ERROR(403, "Tài khoản này chưa được xác thực!");

              // CHECK OTP
              const cacheAction = {
                     key: `app:user:auth:get_otp:forgot_password:${user.id}`,
              };
              const otpCode = await REDIS.get(cacheAction.key);
              if (!otpCode || otpCode.code != otp) return RESP_DATA.ERROR(403, "Mã OTP không chính xác!");

              if (PwdValidate.validatePassword(password, user.password))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH.LOGIN_FAIL,
                            // TEXT_ENUM.ERROR_AUTH.LOGIN_FAIL
                            "Mật khẩu mới phải khác mật khẩu cũ!",
                     );
              user.password = password;
              await user.save();
              const userDocument = user.toJSON();
              delete userDocument.password;

              // Xóa cache OTP
              REDIS.delete(cacheAction.key);

              return RESP_DATA.SUCCESS(200, "Mật khẩu đã được thay đổi!");
       },
};
