const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameXocdiaBalanceFluctModel } = require("@Models/game/xocdia/xocdia_balance_fluct.model");

function mergeRefurnList(listRefurn) {
       const ketQua = {};
       listRefurn.forEach((item) => {
              const key = `${item.id}-${item.username}`; // Sử dụng id thay vì uid

              if (ketQua[key]) {
                     ketQua[key].refurn += item.refurn;
              } else {
                     ketQua[key] = {
                            id: item.id, // Sử dụng id thay vì uid
                            username: item.username,
                            refurn: item.refurn,
                     };
              }
       });
       return Object.values(ketQua);
}

function filterRefurnList(listRefurn) {
       return listRefurn.filter((item) => item.refurn > 0);
}

module.exports = {
       RefurnBet: async (ROOM, arrBet) => {
              if (arrBet.length == 0) return;
              let listRefurn = [];
              listRefurn = filterRefurnList(mergeRefurnList(arrBet));

              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     const refurn = await Promise.all(
                            listRefurn.map(async (item) => {
                                   try {
                                          const user = await AppUserModel.findOne({
                                                 where: { id: item.id },
                                          });
                                          if (user) {
                                                 const beforeBalance = user.balance;
                                                 user.balance += item.refurn;
                                                 const afterBalance = user.balance;
                                                 await user.save();
                                                 await GameXocdiaUserModel.increment("total_refurn", {
                                                        by: item.refurn, // giá trị tăng
                                                        where: {
                                                               uid: user.id,
                                                        },
                                                 });

                                                 await AppUserBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        user.id,
                                                        user.username,
                                                        AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_REFURN_BET,
                                                        AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
                                                        AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        item.refurn,
                                                        beforeBalance,
                                                        afterBalance,
                                                        `Hoàn cược ${UTIL.numberWithCommas(item.refurn)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          } else {
                                                 console.log(`Không tìm thấy người dùng có ID: ${item.id}`);
                                          }
                                   } catch (error) {
                                          console.error(
                                                 `Lỗi khi cộng tiền cho người dùng ${item.username} (ID: ${item.id}):`,
                                                 error,
                                          );
                                   }
                            }),
                     );
              }

              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     const refurn = await Promise.all(
                            listRefurn.map(async (item) => {
                                   try {
                                          const user = await GameXocdiaPrivateRoomUserModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        uid: item.id,
                                                 },
                                          });
                                          if (user) {
                                                 const beforeBalance = user.balance;
                                                 user.balance += item.refurn;
                                                 user.total_refurn += item.refurn;
                                                 const afterBalance = user.balance;
                                                 await user.save();

                                                 await GameXocdiaBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        user.id,
                                                        user.username,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM
                                                               .GAME_REFURN_BET,
                                                        item.refurn,
                                                        beforeBalance,
                                                        afterBalance,
                                                        `Hoàn cược ${UTIL.numberWithCommas(item.refurn)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          } else {
                                                 console.log(`Không tìm thấy người dùng có ID: ${item.id}`);
                                          }

                                          // await GameXocdiaPrivateRoomUserModel.increment(
                                          //     {
                                          //         balance: item.refurn,
                                          //         total_refurn: item.refurn
                                          //     },
                                          //     {
                                          //         where: { room_code: ROOM.roomCode, uid: item.id }
                                          //     }
                                          // );
                                   } catch (error) {
                                          console.error(
                                                 `Lỗi khi cộng tiền cho người dùng ${item.username} (ID: ${item.id}):`,
                                                 error,
                                          );
                                   }
                            }),
                     );
              }

              return listRefurn;
       },
};
