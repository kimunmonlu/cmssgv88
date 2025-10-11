const ActionLocker = require("@Utils/actionLocker");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
// const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
// const { GameXocdiaChatModel } = require("@Models/game/xocdia/xocdia_chat.model");
const GameXocdiaUserService = require("@Services/game/xocdia/user.service");
const GameXocdiaLogProfitService = require("@Services/game/xocdia/log_profit.service");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameXocdiaBalanceFluctModel } = require("@Models/game/xocdia/xocdia_balance_fluct.model");

module.exports = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       if (UTIL.checkMissingKey(data, "amount")) return;
       if (UTIL.checkMissingKey(data, "username")) return;
       if (UTIL.checkMissingKey(data, "otp")) return;

       const otp = data.otp >> 0;
       const amount = data.amount >> 0;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code])
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOMS[data.room_code].is_locked) {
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

       if (!!ROOMS[data.room_code].is_ended) {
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

       const ROOM = ROOMS[data.room_code];
       if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) return;

       if (ROOM.owner.info && socket.UID != ROOM.owner.info.id)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn không phải chủ phòng!",
                            },
                     }),
              );

       if (socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Hành động không được chấp nhận.!",
                            },
                     }),
              );
       }

       if (amount < 1000)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Số tiền tối thiểu là 1000!",
                            },
                     }),
              );

       const lockAction = {
              key: `xocdia:user:transfer_balance:${ROOM.roomCode}:${socket.UID}`,
              time: 3000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const userTransfer = await AppUserModel.findOne({
                            where: { id: socket.UID },
                     });
                     if (!userTransfer)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Người chuyển không tồn tại!",
                                          },
                                   }),
                            );

                     // CHECK VERIFY PHONE TRƯỚC
                     if (userTransfer.verify == AppUserModel.VERIFY_ENUM.FALSE)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Tài khoản chưa kích hoạt!",
                                          },
                                   }),
                            );

                     let balance = await GameXocdiaUserService.GetUserRoomBalance(ROOM, socket.UID);

                     if (balance < amount)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Số dư của bạn không đủ!",
                                          },
                                   }),
                            );

                     // CHECK OTP
                     const cacheAction = {
                            key: `xocdia:user:otp:transfer_balance:${ROOM.roomCode}:${socket.UID}`,
                     };
                     const otpCode = await REDIS.get(cacheAction.key);

                     if (!otpCode || otpCode.code != otp)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Mã OTP không chính xác!",
                                          },
                                   }),
                            );

                     const userTarget = await AppUserModel.findOne({
                            where: { nickname: data.username },
                     });

                     if (!userTarget)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Người chơi không tồn tại!",
                                          },
                                   }),
                            );

                     if (userTarget.id == socket.UID)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Không thể chuyển cho chính mình!",
                                          },
                                   }),
                            );

                     let balanceTarget = 0;

                     // chuyển cho user target trong phòng
                     const userTargetInRoom = await GameXocdiaPrivateRoomUserModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   uid: userTarget.id,
                            },
                     });
                     if (!userTargetInRoom)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Người chơi không có trong phòng!",
                                          },
                                   }),
                            );

                     // cập nhật số dư user chuyển
                     const userTransferInRoom = await GameXocdiaPrivateRoomUserModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   uid: socket.UID,
                            },
                     });
                     if (!userTransferInRoom)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Người chuyển không có trong phòng!",
                                          },
                                   }),
                            );

                     // người chuyển
                     let ownerBeforeBalance = userTransferInRoom.balance;
                     let ownerAfterBalance = 0;

                     // người nhận
                     let playerBeforeBalance = userTargetInRoom.balance;
                     let playerAfterBalance = 0;

                     userTargetInRoom.balance += amount;
                     userTargetInRoom.total_balance_provided += amount;
                     await userTargetInRoom.save();
                     balanceTarget = userTargetInRoom.balance;
                     playerAfterBalance = balanceTarget;

                     userTransferInRoom.balance -= amount;
                     userTransferInRoom.total_balance_transfered += amount;
                     await userTransferInRoom.save();
                     balance = userTransferInRoom.balance;
                     ownerAfterBalance = balance;

                     // tạo log cho người chuyển
                     await GameXocdiaBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            ROOM.roomCode,
                            ROOM.session,
                            userTransferInRoom.id,
                            userTransferInRoom.username,
                            GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                            GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_OWNER_TRANSFER_TO_PLAYER,
                            amount,
                            ownerBeforeBalance,
                            ownerAfterBalance,
                            `Chuyển ${UTIL.numberWithCommas(amount)} cho player ${userTargetInRoom.username} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                     );
                     // tạo log cho người nhận
                     await GameXocdiaBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            ROOM.roomCode,
                            ROOM.session,
                            userTargetInRoom.id,
                            userTargetInRoom.username,
                            GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                            GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_PLAYER_RECEIVE_BALANCE_FROM_OWNER,
                            amount,
                            playerBeforeBalance,
                            playerAfterBalance,
                            `Nhận ${UTIL.numberWithCommas(amount)} từ chủ phòng ${userTransferInRoom.username} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                     );

                     REDIS.delete(cacheAction.key);

                     // gửi thông báo tới người nhận
                     MAIN_SOCKET.UTIL.emitTo(
                            userTargetInRoom.uid,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "notify",
                                   notify_data: {
                                          type: "success",
                                          message: `Bạn nhận được ${UTIL.numberWithCommas(amount)} từ ${socket.nickname}.`,
                                   },
                            }),
                            ROOM.players,
                     );
                     // cập nhật số dư cho người nhận
                     MAIN_SOCKET.UTIL.emitTo(
                            userTargetInRoom.uid,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.room_code, {
                                          user: {
                                                 room_code: ROOM.roomCode,
                                                 balance: balanceTarget,
                                          },
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                            ROOM.players,
                     );

                     socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "notify",
                                   notify_data: {
                                          type: "success",
                                          message: `Đã chuyển ${UTIL.abbreviateNumber(amount)} tới ${userTarget.nickname}.`,
                                   },
                            }),
                     );

                     // gửi lệnh hiển thị cho chủ phòng
                     if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            GameXocdiaLogProfitService.sendOwnerTransferNotifyReport(ROOM, {
                                   room_code: ROOM.roomCode,
                                   username: userTargetInRoom.username,
                                   nickname: userTarget.nickname,
                                   amount: amount,
                                   time: OS_TIME(),
                                   owner_balance: balance,
                                   player_balance: balanceTarget,
                            });
                     }

                     // cập nhật số dư cho người chuyển
                     return socket.red(
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.room_code, {
                                          user: {
                                                 room_code: ROOM.roomCode,
                                                 balance: balance,
                                          },
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                     );
              },
              lockAction.time,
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
