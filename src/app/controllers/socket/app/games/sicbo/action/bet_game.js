const ActionLocker = require("@Utils/actionLocker");
const GameSicboContants = require("@Utils/contanst/game/sicbo");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameSicboPrivateRoomUserModel } = require("@Models/game/sicbo/sicbo_private_room_user.model");
const { GameSicboUserModel } = require("@Models/game/sicbo/sicbo_user.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameSicboBalanceFluctModel } = require("@Models/game/sicbo/sicbo_balance_fluct.model");

const DOOR_ENUM = GameSicboContants.DOOR_ENUM;

module.exports = async function (socket, data) {
       if (
              UTIL.checkMissingKey(data, "room_code") &&
              UTIL.checkMissingKey(data, "door") &&
              UTIL.checkMissingKey(data, "amount")
       )
              return;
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

       if (Object.values(DOOR_ENUM).filter(door => door !== DOOR_ENUM.SMALL && door !== DOOR_ENUM.BIG).includes(data.door) && ROOM.contractor.info == null)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Không có người thầu vị để cược!",
                            },
                     }),
              );

       // không cho người thầu vị đặt vào các cửa ngoại trừ cửa vị
       if (ROOM.contractor.info !== null && ROOM.contractor.info.id == socket.UID) {
              let allowedState = false;
              if ([DOOR_ENUM.SMALL, DOOR_ENUM.BIG].includes(data.door)) allowedState = true;
              if (allowedState)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "sicbo",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn không thể cược vào cửa này!",
                                   },
                            }),
                     );
       }

       if (
              ROOM.state == ROOM.STATE_ENUM.FINISH ||
              ROOM.state == ROOM.STATE_ENUM.WAIT_RESULT ||
              ROOM.state == ROOM.STATE_ENUM.REFURN_BET ||
              ROOM.state == ROOM.STATE_ENUM.STOP_BET
       )
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Chưa tới thời gian đặt cược!",
                            },
                     }),
              );

       if (!Object.values(DOOR_ENUM).includes(data.door))
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Cửa đặt không hợp lệ!",
                            },
                     }),
              );

       const amount = data.amount >> 0;
       if (amount < 10000)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Số tiền cược không hợp lệ!",
                            },
                     }),
              );

       if (amount < ROOM.bet.minBet)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: `Số tiền cược tối thiểu là ${UTIL.numberWithCommas(ROOM.bet.minBet)}!`,
                            },
                     }),
              );

       if (amount > ROOM.bet.maxBet)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: `Số tiền cược tối đa là ${UTIL.numberWithCommas(ROOM.bet.maxBet)}!`,
                            },
                     }),
              );

       /**
        * kiểm tra các cửa vị đã vượt quá giới hạn cho phép cược chưa
        * giới hạn nhận cược của các cửa này tỷ lệ thuận vào % so với số dư người thầu vị
        */
       if (Object.values(DOOR_ENUM).filter(door => door !== DOOR_ENUM.SMALL && door !== DOOR_ENUM.BIG).includes(data.door)) {
              if (ROOM.betMaxChildDoor[data.door] > 0) {
                     // nếu = 0 thì ko giới hạn đặt
                     const tempMaxBetDoor = ROOM.betDoorAmount[data.door] + amount;
                     if (tempMaxBetDoor > ROOM.betMaxChildDoor[data.door])
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "sicbo",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Cửa này không thể cược thêm!",
                                          },
                                   }),
                            );
              }
       }

       const lockAction = {
              key: `sicbo:user:bet_game:${ROOM.roomCode}:${socket.UID}`,
              time: 300, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     let beforeBalance = 0;
                     let afterBalance = 0;

                     if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) {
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

                            if (user.balance < amount)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "sicbo",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Số dư của bạn không đủ!",
                                                 },
                                          }),
                                   );

                            // check giới hạn nhận tiền của cửa vị ở đây
                            beforeBalance = user.balance;
                            user.balance -= amount;
                            await user.save();
                            // await user.reload();
                            afterBalance = user.balance;

                            await GameSicboUserModel.increment("total_bet", {
                                   by: amount, // giá trị tăng
                                   where: { uid: user.id },
                            });

                            await AppUserBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   user.id,
                                   user.username,
                                   AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                   AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_BET,
                                   AppUserBalanceFluctModel.GAME_NAME.SICBO,
                                   AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                   ROOM.roomCode,
                                   ROOM.session,
                                   amount,
                                   beforeBalance,
                                   afterBalance,
                                   `Cược ${UTIL.numberWithCommas(amount)} vào cửa ${GameUtils.getDoorsText(data.door)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                            );
                     }

                     if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            const user = await GameSicboPrivateRoomUserModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          uid: socket.UID,
                                   },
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

                            if (user.balance < amount)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "sicbo",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Số dư của bạn không đủ!",
                                                 },
                                          }),
                                   );

                            // check giới hạn nhận tiền của cửa vị ở đây
                            beforeBalance = user.balance;
                            user.balance -= amount;
                            user.total_bet += amount;
                            await user.save();
                            // await user.reload();
                            afterBalance = user.balance;

                            await GameSicboBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   ROOM.roomCode,
                                   ROOM.session,
                                   user.id,
                                   user.username,
                                   GameSicboBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                   GameSicboBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_BET,
                                   amount,
                                   beforeBalance,
                                   afterBalance,
                                   `Cược ${UTIL.numberWithCommas(amount)} vào cửa ${GameUtils.getDoorsText(data.door)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                            );
                     }

                     // cập nhật số lượng tiền show các cửa
                     ROOM.betDoorAmount[data.door] += amount;

                     // cập nhật số lượng người cược vào cửa
                     const userBetData = GameUtils.getDataBetDoors(ROOM.listBetShow, [data.door], socket.UID);
                     ROOM.betPlayerCount[data.door] += userBetData.data.length > 0 ? 0 : 1;

                     const betId = GameUtils.generateUniqueKey();
                     const betObj = {
                            key: betId,
                            is_bot: false,
                            id: socket.UID,
                            username: socket.username,
                            door: data.door,
                            amount: amount,
                            time: OS_TIME(),
                     };

                     // push bet vào list cược
                     ROOM.listBet.push(betObj);
                     ROOM.listBetShow.push(betObj);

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
       ); // Lock 300ms

       if (!actionHandle)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );
};
