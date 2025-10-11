const { Op } = require("sequelize");
const GameXocdiaContants = require("@Utils/contanst/game/xocdia");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameXocdiaBalanceFluctModel } = require("@Models/game/xocdia/xocdia_balance_fluct.model");

const DOOR_ENUM = GameXocdiaContants.DOOR_ENUM;
const DOOR_NORMAL = [DOOR_ENUM.EVEN, DOOR_ENUM.ODD];
const DOOR_BIG = [DOOR_ENUM.EVEN_LOW, DOOR_ENUM.EVEN_HIGH, DOOR_ENUM.ODD_LOW, DOOR_ENUM.ODD_HIGH];
const DOOR_CHILD = [DOOR_ENUM.RED3, DOOR_ENUM.RED4, DOOR_ENUM.WHITE3, DOOR_ENUM.WHITE4];

module.exports = async function (socket, data) {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[socket.ROOM_CODE];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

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

       const isValidState = [ROOM.STATE_ENUM.START_NORMAL_BET, ROOM.STATE_ENUM.START_BIG_BET].includes(ROOM.state);

       // không cho hủy lúc thời gian 1
       if (!isValidState || ROOM.currentTime <= 1)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Đã hết thời gian hủy cược!",
                            },
                     }),
              );

       // check spam
       const spamAction = {
              key: `xocdia:user:cancel_bet`,
              action: `room_${ROOM.roomCode}`,
              time: 1,
       };
       const allowed = await REDIS.checkSpam(spamAction.key, spamAction.action, spamAction.time);
       if (!allowed)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );

       let doorCancel = [
              ...DOOR_CHILD,
              ...(ROOM.state === ROOM.STATE_ENUM.START_NORMAL_BET ? DOOR_NORMAL : []),
              ...(ROOM.state === ROOM.STATE_ENUM.START_BIG_BET ? DOOR_BIG : []),
       ];

       // // hủy cược tất cả ô vị trong database của cược toàn phiên
       // await GameXocdiaBetOrderModel.destroy({
       //     where: {
       //         room_code: ROOM.roomCode,
       //         session: ROOM.session,
       //         uid: socket.UID,
       //         bet_door: { [Op.or]: DOOR_CHILD }
       //     },
       //     force: true
       // });

       // console.log({
       //     room_code: ROOM.roomCode,
       //     session: ROOM.session,
       //     uid: socket.UID,
       //     bet_door: { [Op.or]: DOOR_CHILD }
       // });

       // cập nhật số lượng tiền show các cửa
       // cập nhật số lượng người cược vào cửa
       Promise.allSettled(
              doorCancel.map(async (door) => {
                     const betCancelData = GameUtils.getDataBetDoors(ROOM.listBetShow, [door], socket.UID);
                     if (betCancelData.total <= 0) return;
                     ROOM.betDoorAmount[door] -= betCancelData.total;
                     ROOM.betPlayerCount[door] -= betCancelData.total > 0 ? 1 : 0;
                     return true;
              }),
       );

       // listBet sẽ reset về [] khi cân cửa nên không dùng mảng này để check
       const betCancelData = GameUtils.getDataBetDoors(ROOM.listBetShow, doorCancel, socket.UID);
       if (betCancelData.data.length <= 0 && betCancelData.total <= 0) return; // nếu ko có cược

       // cập nhật list cược && list cược show
       GameUtils.removeBetsByKey(ROOM.listBet, betCancelData.data);
       GameUtils.removeBetsByKey(ROOM.listBetShow, betCancelData.data);

       // cập nhật lại bên trong listBetEquals
       DOOR_CHILD.forEach((door) => {
              const betCancelDataChild = GameUtils.getDataBetDoors(ROOM.listBetEquals[door], [door], socket.UID);
              if (betCancelDataChild.data.length <= 0 && betCancelDataChild.total <= 0) return;
              GameUtils.removeBetsByKey(ROOM.listBetEquals[door], betCancelDataChild.data);
       });

       const balanceRefurn = betCancelData.total;
       let beforeBalance = 0;
       let afterBalance = 0;

       if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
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
              beforeBalance = user.balance;
              user.balance += balanceRefurn;
              await user.save();
              // Giảm lại total_bet (nếu muốn ghi nhận số tiền đã hoàn)
              GameXocdiaUserModel.increment("total_bet", {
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
                     AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
                     AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                     ROOM.roomCode,
                     ROOM.session,
                     balanceRefurn,
                     beforeBalance,
                     afterBalance,
                     `Hủy Cược ${UTIL.numberWithCommas(balanceRefurn)} phòng ${ROOM.roomCode} phiên ${ROOM.session} state ${ROOM.state}`,
              );
       }

       if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
              const user = await GameXocdiaPrivateRoomUserModel.findOne({
                     where: { room_code: ROOM.roomCode, uid: socket.UID },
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
              beforeBalance = user.balance;
              user.balance += balanceRefurn;
              user.total_bet -= balanceRefurn;
              if (user.total_bet < 0) user.total_bet = 0; // tránh âm nếu bị lỗi logic
              await user.save();
              afterBalance = user.balance;

              await GameXocdiaBalanceFluctModel.createBalaceFluct(
                     null,
                     null,
                     ROOM.roomCode,
                     ROOM.session,
                     user.id,
                     user.username,
                     GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                     GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_CANCEL_BET,
                     balanceRefurn,
                     beforeBalance,
                     afterBalance,
                     `Hủy Cược ${UTIL.numberWithCommas(balanceRefurn)} phòng ${ROOM.roomCode} phiên ${ROOM.session} state ${ROOM.state}`,
              );
       }

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            call_update: true,
                            room_code: ROOM.roomCode,
                     }),
              ),
       );
};
