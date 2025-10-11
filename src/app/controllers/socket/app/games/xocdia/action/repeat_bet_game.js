const { Op, literal } = require("sequelize");
const ActionLocker = require("@Utils/actionLocker");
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

       if (
              ROOM.state == ROOM.STATE_ENUM.FINISH ||
              ROOM.state == ROOM.STATE_ENUM.WAIT_RESULT ||
              ROOM.state == ROOM.STATE_ENUM.REFURN_BET ||
              ROOM.state == ROOM.STATE_ENUM.STOP_BET_NORMAL ||
              ROOM.state == ROOM.STATE_ENUM.STOP_BET_BIG
       )
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Chưa tới thời gian đặt cược!",
                            },
                     }),
              );

       const lockAction = {
              key: `xocdia:user:repeat_bet_game:${ROOM.roomCode}:${socket.UID}`,
              time: 1000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const lastBetOrder = await GameXocdiaBetOrderModel.findAll({
                            where: {
                                   room_code: ROOM.roomCode,
                                   uid: socket.UID,
                                   paid: GameXocdiaBetOrderModel.PAID_ENUM.TRUE,
                                   session: {
                                          [Op.eq]: literal(`(
                        SELECT MAX(session) FROM ${GameXocdiaBetOrderModel.TABLE_NAME}
                        WHERE room_code = '${ROOM.roomCode}'
                        AND uid = ${socket.UID}
                        AND paid = ${GameXocdiaBetOrderModel.PAID_ENUM.TRUE}
                    )`),
                                   },
                            },
                            attributes: {
                                   exclude: [
                                          "is_bot",
                                          "uid",
                                          "total_win",
                                          "total_lose",
                                          "session",
                                          "total_refurn",
                                          "is_win",
                                          "deletedAt",
                                   ],
                            },
                            order: [["createdAt", "DESC"]],
                     });
                     if (!lastBetOrder || lastBetOrder.length <= 0)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Không có lệnh cược gần nhất!",
                                          },
                                   }),
                            );

                     const getLastBetOrder = GameUtils.extractMultiOrders(lastBetOrder, GameXocdiaContants.DOOR_ENUM);
                     if (getLastBetOrder.data.length <= 0)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Không có lệnh cược gần nhất!",
                                          },
                                   }),
                            );

                     const lastBetOrderSession = lastBetOrder[0].session;

                     const validDoors = [
                            ...(ROOM.state === ROOM.STATE_ENUM.START_NORMAL_BET ? [...DOOR_NORMAL, ...DOOR_CHILD] : []),
                            ...(ROOM.state === ROOM.STATE_ENUM.START_BIG_BET ? DOOR_BIG : []),
                     ];

                     let totalBet = 0;
                     const doorBetRepeat = getLastBetOrder.data.filter((bet) => {
                            if (validDoors.includes(bet.door)) {
                                   totalBet += bet.total;
                                   return true;
                            }
                            return false;
                     });

                     /**
                      * kiểm tra các cửa vị đã vượt quá giới hạn cho phép cược chưa
                      * giới hạn nhận cược của các cửa này tỷ lệ thuận vào % so với số dư người thầu vị
                      */
                     let childDoorIsAllowBet = true;

                     for (const bet of doorBetRepeat) {
                            if (DOOR_CHILD.includes(bet.door)) {
                                   if (ROOM.betMaxChildDoor[bet.door] > 0) {
                                          // nếu = 0 thì là cửa đang ko giới hạn đặt
                                          const tempMaxBetDoor = ROOM.betDoorAmount[bet.door] + bet.total;
                                          if (tempMaxBetDoor > ROOM.betMaxChildDoor[bet.door]) {
                                                 childDoorIsAllowBet = false;
                                                 break;
                                          }
                                   }
                            }
                     }

                     if (!childDoorIsAllowBet)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "xocdia",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Thao tác thất bại!",
                                          },
                                   }),
                            );

                     let beforeBalance = 0;
                     let afterBalance = 0;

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

                            if (user.balance < totalBet)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Số dư của bạn không đủ!",
                                                 },
                                          }),
                                   );

                            beforeBalance = user.balance;
                            user.balance -= totalBet;
                            await user.save();
                            // await user.reload();
                            afterBalance = user.balance;

                            await GameXocdiaUserModel.increment("total_bet", {
                                   by: totalBet, // giá trị tăng
                                   where: { uid: user.id },
                            });

                            await AppUserBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   user.id,
                                   user.username,
                                   AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                   AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_REPEAT_BET,
                                   AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
                                   AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                   ROOM.roomCode,
                                   ROOM.session,
                                   totalBet,
                                   beforeBalance,
                                   afterBalance,
                                   `Cược lặp lại phiên ${lastBetOrderSession} tổng ${UTIL.numberWithCommas(totalBet)} phòng ${ROOM.roomCode} phiên ${ROOM.session} state ${ROOM.state}`,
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

                            if (user.balance < totalBet)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Số dư của bạn không đủ!",
                                                 },
                                          }),
                                   );

                            // check giới hạn nhận tiền của cửa vị ở đây
                            beforeBalance = user.balance;
                            user.balance -= totalBet;
                            user.total_bet += totalBet;
                            await user.save();
                            // await user.reload();
                            afterBalance = user.balance;

                            await GameXocdiaBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   ROOM.roomCode,
                                   ROOM.session,
                                   user.id,
                                   user.username,
                                   GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                   GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_REPEAT_BET,
                                   totalBet,
                                   beforeBalance,
                                   afterBalance,
                                   `Cược lặp lại phiên ${lastBetOrderSession} tổng ${UTIL.numberWithCommas(totalBet)} phòng ${ROOM.roomCode} phiên ${ROOM.session} state ${ROOM.state}`,
                            );
                     }

                     for (const bet of doorBetRepeat) {
                            // cập nhật số lượng tiền show các cửa
                            ROOM.betDoorAmount[bet.door] += bet.total;
                            // cập nhật số lượng người cược vào cửa
                            const userBetData = GameUtils.getDataBetDoors(ROOM.listBetShow, [bet.door], socket.UID);
                            ROOM.betPlayerCount[bet.door] += userBetData.data.length > 0 ? 0 : 1;

                            const betId = GameUtils.generateUniqueKey();
                            const betObj = {
                                   key: betId,
                                   is_bot: false,
                                   id: socket.UID,
                                   username: socket.username,
                                   door: bet.door,
                                   amount: bet.total,
                                   time: OS_TIME(),
                            };
                            // push bet vào list cược
                            ROOM.listBet.push(betObj);
                            ROOM.listBetShow.push(betObj);
                     }

                     return socket.red(
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.room_code, {
                                          user: {
                                                 room_code: ROOM.roomCode,
                                                 balance: afterBalance,
                                          },
                                          bet_status: true,
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                     );
              },
              lockAction.time,
              false,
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
