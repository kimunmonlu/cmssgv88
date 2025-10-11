const ActionLocker = require("@Utils/actionLocker");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserTelegramModel } = require("@Models/app/telegram/telegram.model");

const VerifyPhone = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "otp")) return;

       const otp = data.otp >> 0;

       const lockAction = {
              key: `app:user:security:verify_phone:${socket.UID}`,
              time: 5000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const user = await AppUserModel.findOne({
                            where: { id: socket.UID },
                     });

                     if (!user)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tài khoản không tồn tại!",
                                          },
                                   }),
                            );

                     if (user.phone != null)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Tài khoản của bạn đã được kích hoạt!",
                                          },
                                   }),
                            );

                     const cacheAction = {
                            key: `app:user:otp:very_phone:${otp}`,
                     };
                     const otpVerify = await REDIS.get(cacheAction.key);
                     if (!otpVerify)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Mã OTP kích hoạt không đúng!",
                                          },
                                   }),
                            );
                     if (UTIL.checkMissingKey(otpVerify, "code") || UTIL.checkMissingKey(otpVerify, "telegramId"))
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Mã OTP kích hoạt đã hết hiệu lực!",
                                          },
                                   }),
                            );
                     const telegramForm = await AppUserTelegramModel.findOne({
                            where: { user_id: otpVerify.telegramId },
                     });
                     if (!telegramForm)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Bạn chưa thực hiện chia sẻ số điện thoại!",
                                          },
                                   }),
                            );
                     if (telegramForm.uid != null) {
                            if (telegramForm.uid != socket.UID) {
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "notify",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Số điện thoại đã được kích hoạt cho tài khoản khác!",
                                                 },
                                          }),
                                   );
                            } else {
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "notify",
                                                 notify_data: {
                                                        type: "success",
                                                        message: "Bạn đã kích hoạt tài khoản rồi!",
                                                 },
                                          }),
                                   );
                            }
                     }
                     user.phone = telegramForm.phone_number;
                     user.verify = AppUserModel.VERIFY_ENUM.TRUE;
                     user.telegram_id = telegramForm.user_id;
                     await user.save();
                     telegramForm.uid = user.id;
                     await telegramForm.save();

                     // hủy redis cache
                     REDIS.delete(cacheAction.key);

                     // cập nhật thông tin user
                     socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                   user: {
                                          phone: user.phone,
                                          verify: user.verify,
                                          telegram_id: user.telegram_id,
                                   },
                            }),
                     );

                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "notify",
                                   notify_data: {
                                          type: "success",
                                          message: "Kích hoạt tài khoản thành công!",
                                   },
                            }),
                     );
              },
              lockAction.time,
              false,
       ); // Lock 300ms

       if (!actionHandle)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );
};

const GetOtpCode = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "action")) return;
       const ACTION_ENUM = ["transfer_balance", "forgot_password", "withdraw", "change_password"];
       if (!ACTION_ENUM.includes(data.action)) return;

       const lockAction = {
              key: `app:user:security:${data.action}:${socket.UID}`,
              time: 5000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const user = await AppUserModel.findOne({
                            where: { id: socket.UID },
                     });
                     if (!user)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tài khoản không tồn tại!",
                                          },
                                   }),
                            );

                     if (user.verify == AppUserModel.VERIFY_ENUM.FALSE || user.phone == null)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tài khoản chưa kích hoạt!",
                                          },
                                   }),
                            );

                     if (user.telegram_id == null)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Không tìm thấy cuộc hội thoại Telegram!",
                                          },
                                   }),
                            );

                     const cacheAction = {
                            key: `app:user:security:get_otp:${data.action}:${socket.UID}`,
                            time: 60 * 5, // 5 phút
                     };
                     const oldOtpCode = await REDIS.get(cacheAction.key);
                     if (oldOtpCode)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Mã OTP đã được gửi!",
                                          },
                                   }),
                            );

                     const newOtpCode = UTIL.getRandomInt(10000, 99999);
                     await REDIS.setex(cacheAction.key, cacheAction.time, {
                            code: newOtpCode,
                     });

                     TELEGRAM_BOT.sendMessage(
                            user.telegram_id,
                            `*MÃ OTP CỦA BẠN LÀ*: *${newOtpCode}*.\n*Lưu ý: Mã OTP chỉ có hiệu lực trong 1 phút.*`,
                            {
                                   parse_mode: "markdown",
                                   reply_markup: {
                                          remove_keyboard: true,
                                   },
                            },
                     );

                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "notify",
                                   notify_data: {
                                          type: "success",
                                          message: "Mã OTP đã được gửi!",
                                   },
                            }),
                     );
              },
              lockAction.time,
              false,
       ); // Lock 300ms

       if (!actionHandle)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "info",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );
};

module.exports = {
       onData: (socket, data) => {
              if (void 0 !== data.verify) VerifyPhone(socket, data.verify);
              if (void 0 !== data.get_otp) GetOtpCode(socket, data.get_otp);
       },
};
