const ActionLocker = require("@Utils/actionLocker");
const GameConstant = require("@Utils/contanst/game");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaChatModel } = require("@Models/game/xocdia/xocdia_chat.model");
const { DealerBalanceFluctModel } = require("@Models/dealer/balance/balance_fluct.model");
const { GameXocdiaUserTipModel } = require("@Models/game/xocdia/xocdia_user_tips.model");
const { AppUserTipModel } = require("@Models/app/tip/tip.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameXocdiaBalanceFluctModel } = require("@Models/game/xocdia/xocdia_balance_fluct.model");

module.exports = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code") && UTIL.checkMissingKey(data, "amount")) return;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code])
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       const ROOM = ROOMS[data.room_code];

       if (!!ROOM.is_locked) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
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
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       if (ROOM.dealer.info == null)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Chưa có Dealer trong phòng!",
                            },
                     }),
              );

       if (socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Hành động không được chấp nhận.!",
                            },
                     }),
              );
       }

       const amount = data.amount >> 0;

       if (amount < 1000)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Số tiền tip không hợp lệ!",
                            },
                     }),
              );

       const lockAction = {
              key: `xocdia:user:tip_dealer:${ROOM.dealer.info.id}:${ROOM.roomCode}:${socket.UID}`,
              time: 3000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const dealerInfo = await AppUserModel.findOne({
                            where: {
                                   id: ROOM.dealer.info.id,
                                   account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                            },
                     });
                     if (!dealerInfo)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "xocdia",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Không tìm thấy dealer phòng!",
                                          },
                                   }),
                            );

                     // dồn tip
                     let sessionSet = ROOM.state !== ROOM.STATE_ENUM.FINISH ? ROOM.session : ROOM.session + 1;

                     let dealerBeforeBalance = dealerInfo.balance;
                     let userBeforeBalance = 0;
                     let balance = 0;

                     if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                            const user = await AppUserModel.findOne({
                                   where: { id: socket.UID },
                            });
                            if (!user)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Không tìm thấy người dùng!",
                                                 },
                                          }),
                                   );
                            userBeforeBalance = user.balance;

                            if (user.balance < amount)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Số dư của bạn không đủ!",
                                                 },
                                          }),
                                   );

                            user.balance -= amount;
                            await user.save();
                            await user.reload();
                            balance = user.balance;

                            GameXocdiaUserModel.increment("total_dealer_tip", {
                                   by: amount, // giá trị tăng
                                   where: { uid: user.id },
                            });
                            GameXocdiaSessionModel.increment("total_dealer_tip", {
                                   by: amount, // giá trị tăng
                                   where: {
                                          room_code: ROOM.roomCode,
                                          session: ROOM.session,
                                   },
                            });

                            dealerInfo.balance += amount;
                            dealerInfo.save();

                            await AppUserBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   user.id,
                                   user.username,
                                   AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                   AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_TIP,
                                   AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
                                   AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                   ROOM.roomCode,
                                   ROOM.session,
                                   amount,
                                   userBeforeBalance,
                                   balance,
                                   `Tip ${UTIL.numberWithCommas(amount)} cho delaer ${dealerInfo.username} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                            );
                     }

                     if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            const user = await GameXocdiaPrivateRoomUserModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          uid: socket.UID,
                                   },
                            });
                            if (!user)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Không tìm thấy người dùng!",
                                                 },
                                          }),
                                   );

                            userBeforeBalance = user.balance;

                            if (user.balance < amount)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Số dư của bạn không đủ!",
                                                 },
                                          }),
                                   );

                            user.balance -= amount;
                            user.total_dealer_tip += amount;
                            await user.save();
                            await user.reload();
                            balance = user.balance;

                            dealerInfo.balance += amount;
                            dealerInfo.save();

                            const dealerPrv = await GameXocdiaPrivateRoomUserModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          uid: ROOM.dealer.info.id,
                                   },
                            });
                            if (dealerPrv) {
                                   dealerPrv.balance += amount;
                                   dealerPrv.save();
                            }

                            await GameXocdiaBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   ROOM.roomCode,
                                   ROOM.session,
                                   user.id,
                                   user.username,
                                   GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                   GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_TIP,
                                   amount,
                                   userBeforeBalance,
                                   balance,
                                   `Tip ${UTIL.numberWithCommas(amount)} cho delaer ${dealerInfo.username} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                            );
                     }

                     const userTip = GameXocdiaUserTipModel.create({
                            room_code: ROOM.roomCode,
                            session: sessionSet,
                            uid: socket.UID,
                            username: socket.username,
                            dealer_uid: dealerInfo.id,
                            dealer_username: dealerInfo.username,
                            amount: amount,
                            user_before_balance: userBeforeBalance,
                            user_after_balance: balance,
                            dealer_before_balance: dealerBeforeBalance,
                            dealer_after_balance: dealerInfo.balance,
                            note: `Phòng ${ROOM.roomCode}, phiên: #${sessionSet} - ${socket.username} tip cho dealer ${UTIL.numberWithCommas(amount)}.`,
                     });

                     const logUserTip = AppUserTipModel.create({
                            game_name: GameConstant.GAME_NAME.XOCDIA,
                            game_type: GameConstant.GAME_TYPE.ROOM,
                            room_code: ROOM.roomCode,
                            session: sessionSet,
                            uid: socket.UID,
                            username: socket.username,
                            dealer_uid: dealerInfo.id,
                            dealer_username: dealerInfo.username,
                            amount: amount,
                            user_before_balance: userBeforeBalance,
                            user_after_balance: balance,
                            dealer_before_balance: dealerBeforeBalance,
                            dealer_after_balance: dealerInfo.balance,
                            note: `Phòng ${ROOM.roomCode}, phiên: #${sessionSet} - ${socket.username} tip cho dealer ${UTIL.numberWithCommas(amount)}.`,
                     });

                     const dealerBalanceFluct = DealerBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            dealerInfo.id,
                            dealerInfo.username,
                            DealerBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                            DealerBalanceFluctModel.TRANSACTION_TYPE_ENUM.CUSTOMER_TIPS,
                            GameConstant.GAME_NAME.XOCDIA,
                            GameConstant.GAME_TYPE.ROOM,
                            ROOM.roomCode,
                            sessionSet,
                            amount,
                            dealerBeforeBalance,
                            dealerInfo.balance,
                            `Phòng ${ROOM.roomCode}, phiên: #${sessionSet} - ${socket.username} tip cho dealer ${UTIL.numberWithCommas(amount)}.`,
                            DealerBalanceFluctModel.STATUS_ENUM.SUCCESS,
                     );

                     socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: `Cám ơn bạn đã tip cho dealer ${ROOM.dealer.info.name}.`,
                                   },
                            }),
                     );

                     // gửi lệnh hiển thị cho dealer đang xem
                     Object.values(ROOM.players).forEach((socketConn) => {
                            if (
                                   socketConn &&
                                   socketConn.readyState === 1 &&
                                   typeof socketConn.red === "function" &&
                                   socketConn.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER
                            ) {
                                   socketConn.red(
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        dealer: {
                                                               customer_tip: {
                                                                      amount: amount,
                                                                      username: socket.username,
                                                                      nickname: socket.nickname,
                                                               },
                                                        },
                                                 }),
                                          ),
                                   );
                            }
                     });

                     const chat = await GameXocdiaChatModel.create({
                            room_code: ROOM.roomCode,
                            content: `Đã tip cho dealer ${UTIL.abbreviateNumber(amount)}`,
                            type: "text",
                            uid: socket.UID,
                            username: socket.username || "",
                            nickname: socket.nickname || "",
                            color_username: "#FF0000",
                            color_content: "#00FF0A",
                     });

                     // push to chat
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          chat: {
                                                 new_chat: {
                                                        type: chat.type,
                                                        color_username: chat.color_username,
                                                        color_content: chat.color_content,
                                                        content: chat.content,
                                                        uid: chat.uid,
                                                        username: chat.username,
                                                        nickname: chat.nickname,
                                                        createdAt: chat.createdAt,
                                                 },
                                          },
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                     );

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
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );
};
