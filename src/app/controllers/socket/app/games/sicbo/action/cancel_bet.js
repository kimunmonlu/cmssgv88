const GameSicboContants = require("@Utils/contanst/game/sicbo");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameSicboPrivateRoomUserModel } = require("@Models/game/sicbo/sicbo_private_room_user.model");
const { GameSicboUserModel } = require("@Models/game/sicbo/sicbo_user.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameSicboBalanceFluctModel } = require("@Models/game/sicbo/sicbo_balance_fluct.model");

const DOOR_ENUM = GameSicboContants.DOOR_ENUM;
// Tất cả các cửa có thể hủy cược trong sicbo
const DOOR_CANCEL = Object.values(DOOR_ENUM);

module.exports = async function (socket, data) {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       const GAME = GAMES.SICBO;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[socket.ROOM_CODE];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOM.is_locked) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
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
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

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

       const isValidState = ROOM.state === ROOM.STATE_ENUM.START_BET;

       // không cho hủy lúc thời gian 1
       if (!isValidState || ROOM.currentTime <= 1)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Đã hết thời gian hủy cược!",
                            },
                     }),
              );

       // check spam
       const spamAction = {
              key: `sicbo:user:cancel_bet`,
              action: `room_${ROOM.roomCode}`,
              time: 1,
       };
       const allowed = await REDIS.checkSpam(spamAction.key, spamAction.action, spamAction.time);
       if (!allowed)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );

       // cập nhật số lượng tiền show các cửa
       // cập nhật số lượng người cược vào cửa
       Promise.allSettled(
              DOOR_CANCEL.map(async (door) => {
                     const betCancelData = GameUtils.getDataBetDoors(ROOM.listBetShow, [door], socket.UID);
                     if (betCancelData.total <= 0) return;
                     ROOM.betDoorAmount[door] -= betCancelData.total;
                     return true;
              }),
       );

       // listBet sẽ reset về [] khi cân cửa nên không dùng mảng này để check
       const betCancelData = GameUtils.getDataBetDoors(ROOM.listBetShow, DOOR_CANCEL, socket.UID);
       if (betCancelData.data.length <= 0 && betCancelData.total <= 0) return; // nếu ko có cược

       // cập nhật list cược && list cược show
       GameUtils.removeBetsByKey(ROOM.listBet, betCancelData.data);
       GameUtils.removeBetsByKey(ROOM.listBetShow, betCancelData.data);

       // cập nhật lại bên trong listBetEquals
       DOOR_CANCEL.forEach((door) => {
              // Kiểm tra xem listBetEquals[door] có tồn tại không
              if (!ROOM.listBetEquals || !ROOM.listBetEquals[door]) return;

              const betCancelDataChild = GameUtils.getDataBetDoors(ROOM.listBetEquals[door], [door], socket.UID);
              if (betCancelDataChild.data.length <= 0 && betCancelDataChild.total <= 0) return;
              GameUtils.removeBetsByKey(ROOM.listBetEquals[door], betCancelDataChild.data);
       });

       // Cập nhật số lượng người cược sau khi đã xóa cược
       DOOR_CANCEL.forEach((door) => {
              const remainingUserBets = GameUtils.getDataBetDoors(ROOM.listBetShow, [door], socket.UID);
              if (remainingUserBets.data.length === 0) {
                     ROOM.betPlayerCount[door] = Math.max(0, ROOM.betPlayerCount[door] - 1);
              }
       });

       const balanceRefurn = betCancelData.total;
       let beforeBalance = 0;
       let afterBalance = 0;

       if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) {
              const user = await AppUserModel.findOne({
                     where: { id: socket.UID },
              });
              if (!user)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "sicbo",
                                   notify_data: {
                                          type: "error",
                                          message: "Không tìm thấy người dùng!",
                                   },
                            }),
                     );
              beforeBalance = user.balance;
              user.balance += balanceRefurn;
              await user.save();
              // Giảm lại total_bet (nếu muốn ghi nhận số tiền đã hoàn)
              await GameSicboUserModel.increment("total_bet", {
                     by: -balanceRefurn,
                     where: { uid: user.id },
              });
              afterBalance = user.balance;

              await AppUserBalanceFluctModel.createBalaceFluct(
                     null,
                     null,
                     user.id,
                     user.username,
                     AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                     AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_CANCEL_BET,
                     AppUserBalanceFluctModel.GAME_NAME.SICBO,
                     AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                     ROOM.roomCode,
                     ROOM.session,
                     balanceRefurn,
                     beforeBalance,
                     afterBalance,
                     `Hủy Cược ${UTIL.numberWithCommas(balanceRefurn)} phòng ${ROOM.roomCode} phiên ${ROOM.session} state ${ROOM.state}`,
              );
       }

       if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
              const user = await GameSicboPrivateRoomUserModel.findOne({
                     where: { room_code: ROOM.roomCode, uid: socket.UID },
              });
              if (!user)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "sicbo",
                                   notify_data: {
                                          type: "error",
                                          message: "Không tìm thấy người dùng!",
                                   },
                            }),
                     );
              beforeBalance = user.balance;
              user.balance += balanceRefurn;
              user.total_bet -= balanceRefurn;
              if (user.total_bet < 0) user.total_bet = 0; // tránh âm nếu bị lỗi logic
              await user.save();
              afterBalance = user.balance;

              await GameSicboBalanceFluctModel.createBalaceFluct(
                     null,
                     null,
                     ROOM.roomCode,
                     ROOM.session,
                     user.id,
                     user.username,
                     GameSicboBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                     GameSicboBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_CANCEL_BET,
                     balanceRefurn,
                     beforeBalance,
                     afterBalance,
                     `Hủy Cược ${UTIL.numberWithCommas(balanceRefurn)} phòng ${ROOM.roomCode} phiên ${ROOM.session} state ${ROOM.state}`,
              );
       }

       // Gửi notification thành công
       // socket.red(
       //        SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
       //               notify_type: "sicbo",
       //               notify_data: {
       //                      type: "success",
       //                      message: `Hủy cược thành công! Đã hoàn ${UTIL.numberWithCommas(balanceRefurn)} về tài khoản.`,
       //               },
       //        }),
       // );

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            call_update: true,
                            room_code: ROOM.roomCode,
                            user: {
                                   balance: afterBalance,
                            },
                            cancel_bet: {
                                   amount: balanceRefurn,
                                   message: `Đã hủy cược thành công ${UTIL.numberWithCommas(balanceRefurn)}`,
                            },
                     }),
              ),
       );
};
