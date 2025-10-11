const ActionLocker = require("@Utils/actionLocker");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "action") || UTIL.checkMissingKey(data, "room_code")) return;
       const ACTION_ENUM = ["transfer_balance"];
       if (!ACTION_ENUM.includes(data.action)) return;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOM.is_locked) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng chơi đã được đóng!",
                            },
                     }),
              );
       }

       if (!!ROOM.is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       const lockAction = {
              key: `xocdia:user:get_otp:${data.action}:${ROOM.roomCode}:${socket.UID}`,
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
                            key: `xocdia:user:otp:${data.action}:${ROOM.roomCode}:${socket.UID}`,
                            time: 300,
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

                     // console.log("OTP: ", newOtpCode);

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
