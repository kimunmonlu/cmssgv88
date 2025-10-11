const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const XOCDIA_ENUM = require("@Utils/contanst/game/xocdia");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaRatioConfigModel } = require("@Models/game/xocdia/xocdia_ratio_config.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameXocdiaBalanceFluctModel } = require("@Models/game/xocdia/xocdia_balance_fluct.model");

function formatNumberSmart(num, fix = 2) {
       return Number.isInteger(num) ? num : Number(num.toFixed(fix));
}

// Tính phần trăm của number trên thang 0 đến 10 rồi nhân với maxValue
function calculatePercentage(number, maxValue) {
       const percentage = (number / 10) * maxValue; // Tính phần trăm của number trên thang 0 đến 10 rồi nhân với maxValue
       return percentage;
}

function getFeeAmount(bet, percent) {
       // Tiền phí sẽ là tiền cược nhân với tỷ lệ phí
       let fee_amount = bet * (percent / 100);
       return fee_amount;
}

// Tính tiền thắng = cược + (thắng - phí) cho cửa bình thường
function calculateWinningsWithFee(betAmount, oddsA, oddsB, feePercent = 0) {
       const winRatio = oddsB / oddsA;
       const profit = betAmount * winRatio;
       const grossReturn = betAmount + profit;

       // ✅ Tính phí chỉ trên lợi nhuận (profit)
       const feeAmount = profit * (feePercent / 100); // Chỉ tính phí trên profit
       const netReturn = grossReturn - feeAmount;

       return {
              betAmount,
              odds: { bet: oddsA, win: oddsB },
              profit: formatNumberSmart(profit),
              feePercent,
              feeAmount: formatNumberSmart(feeAmount),
              return: formatNumberSmart(netReturn),
       };
}

/**
 * Gom `total_win` và `total_lose` theo `uid`, loại trùng bản ghi
 * @param {Array} betResults - Danh sách bản ghi cược
 * @returns {Array} - Mỗi UID chỉ 1 object, có các field gốc + win/lose đã cộng
 */
function aggregateBetResults(betResults = []) {
       const resultMap = {};

       for (const bet of betResults) {
              if (!bet || !bet.uid) continue;

              const uid = bet.uid;

              if (!resultMap[uid]) {
                     // ✅ Clone object đầu tiên làm đại diện
                     resultMap[uid] = {
                            ...bet,
                            total_win: bet.total_win || 0,
                            total_lose: bet.total_lose || 0,
                     };
              } else {
                     // ✅ Cộng dồn win + lose
                     resultMap[uid].total_win += bet.total_win || 0;
                     resultMap[uid].total_lose += bet.total_lose || 0;
              }
       }

       // ✅ Trả về array duy nhất mỗi uid
       return Object.values(resultMap);
}

const GameUtils = GAMES.XOCDIA.UTIL;

module.exports = {
       PaymentCalculateWinReal: async (ROOM, Session) => {
              const betOrderResults = await GameXocdiaBetOrderModel.findAll({
                     where: {
                            room_code: Session.room_code,
                            session: Session.session,
                            paid: GameXocdiaBetOrderModel.PAID_ENUM.TRUE,
                     },
              });

              // tính toán lại tiền thắng thực tế
              if (betOrderResults.length > 0) {
                     await Promise.all(
                            betOrderResults.map(async function (betOrder) {
                                   if (betOrder.total_win > 0) {
                                          if (
                                                 betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.RED3 ||
                                                 betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.RED4 ||
                                                 betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.WHITE3 ||
                                                 betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.WHITE4
                                          ) {
                                                 betOrder.total_win_real = betOrder.total_win - betOrder.total_bet;
                                                 await betOrder.save();
                                          } else {
                                                 let totalBet = betOrder[betOrder.bet_door];
                                                 betOrder.total_win_real = betOrder.total_win - totalBet;
                                                 await betOrder.save();
                                          }
                                   }
                            }),
                     );
              }

              return true;
       },
       PaymentBetOrder: async (ROOM, betOrderResults) => {
              /***
               * nếu các bản ghi cược này từ phòng public thì số dư thắng thua cuả người chơi
               * là từ số dư chính
               */
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     return await Promise.all(
                            betOrderResults
                                   // .filter(result => result.total_win > 0) // 🔥 Chỉ giữ cược thắng
                                   .map(async function (result) {
                                          if (result.total_win > 0) {
                                                 const user = await AppUserModel.findOne({
                                                        where: {
                                                               id: result.uid,
                                                        },
                                                 });
                                                 if (user) {
                                                        const beforeBalance = user.balance;
                                                        user.balance += result.total_win;
                                                        const afterBalance = user.balance;
                                                        await user.save();
                                                        GameXocdiaUserModel.increment(
                                                               {
                                                                      total_win: result.total_win,
                                                                      total_win_log: result.total_win,
                                                                      total_lose: result.total_lose,
                                                               },
                                                               {
                                                                      where: {
                                                                             uid: result.uid,
                                                                      },
                                                               },
                                                        );

                                                        await AppUserBalanceFluctModel.createBalaceFluct(
                                                               null,
                                                               null,
                                                               user.id,
                                                               user.username,
                                                               AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM
                                                                      .PLUS,
                                                               AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_WIN,
                                                               AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
                                                               AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                                               ROOM.roomCode,
                                                               ROOM.session,
                                                               result.total_win,
                                                               beforeBalance,
                                                               afterBalance,
                                                               `Thắng ${UTIL.numberWithCommas(result.total_win)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                        );
                                                 } else {
                                                        console.log(`Không tìm thấy người dùng có ID: ${result.uid}`);
                                                 }
                                          }
                                          return true;
                                   }),
                     );
              }

              /***
               * nếu các bản ghi cược này từ phòng private thì số dư thắng thua cuả người chơi
               * là từ số dư riêng được cấp cho phòng được lưu trong bảng khác
               */
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     return await Promise.all(
                            betOrderResults
                                   // .filter(result => result.total_win > 0) // 🔥 Chỉ giữ cược thắng
                                   .map(async function (result) {
                                          const user = await GameXocdiaPrivateRoomUserModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        uid: result.uid,
                                                 },
                                          });
                                          if (user) {
                                                 const beforeBalance = user.balance;
                                                 user.balance += result.total_win;
                                                 user.total_win += result.total_win;
                                                 user.total_lose += result.total_lose;
                                                 const afterBalance = user.balance;
                                                 await user.save();

                                                 if (result.total_win > 0) {
                                                        await GameXocdiaBalanceFluctModel.createBalaceFluct(
                                                               null,
                                                               null,
                                                               ROOM.roomCode,
                                                               ROOM.session,
                                                               user.id,
                                                               user.username,
                                                               GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM
                                                                      .PLUS,
                                                               GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM
                                                                      .GAME_WIN,
                                                               result.total_win,
                                                               beforeBalance,
                                                               afterBalance,
                                                               `Thắng ${UTIL.numberWithCommas(result.total_win)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                        );
                                                 }
                                          } else {
                                                 console.log(`Không tìm thấy người dùng có ID: ${result.uid}`);
                                          }

                                          return true;
                                   }),
                     );
              }
       },
       PaymentContractorBetOrder: async (ROOM, Session, ratioConfig, paymentPaid) => {
              const GAME = GAMES.XOCDIA;
              const GameUtils = GAME.UTIL;
              if (ROOM.contractor.info == null) return true;

              const listBetOrders = await GameXocdiaBetOrderModel.findAll({
                     where: {
                            room_code: Session.room_code,
                            session: Session.session,
                            paid: GameXocdiaBetOrderModel.PAID_ENUM.TRUE,
                            bet_door: {
                                   [Op.in]: [
                                          XOCDIA_ENUM.DOOR_ENUM.RED3,
                                          XOCDIA_ENUM.DOOR_ENUM.RED4,
                                          XOCDIA_ENUM.DOOR_ENUM.WHITE3,
                                          XOCDIA_ENUM.DOOR_ENUM.WHITE4,
                                   ],
                            },
                     },
              });

              // xử lý đồng thời các bản ghi cược
              /**
               * Xử lý lịch sử cược của thầu vị
               */
              const contractorReport = {
                     time: OS_TIME(),
                     room_code: ROOM.roomCode,
                     session: Session.session,
                     session_result: Session.result,
                     contractor: {},

                     bet_door: {
                            red4: {
                                   total_bet: 0,
                                   total_win: 0,
                                   total_win_no_fee: 0,
                                   total_lose: 0,
                                   total_fee: 0,
                            },
                            white4: {
                                   total_bet: 0,
                                   total_win: 0,
                                   total_win_no_fee: 0,
                                   total_lose: 0,
                                   total_fee: 0,
                            },
                            red3: {
                                   total_bet: 0,
                                   total_win: 0,
                                   total_win_no_fee: 0,
                                   total_lose: 0,
                                   total_fee: 0,
                            },
                            white3: {
                                   total_bet: 0,
                                   total_win: 0,
                                   total_win_no_fee: 0,
                                   total_lose: 0,
                                   total_fee: 0,
                            },
                     },

                     bet_order: [],

                     total_bet: 0,
                     total_win: 0,
                     total_win_no_fee: 0,
                     total_lose: 0,
                     total_fee: 0,
              };

              const payment = await Promise.all(
                     listBetOrders.map(async function (cuoc) {
                            const ratio = ratioConfig[cuoc.bet_door];
                            const total_fee =
                                   cuoc.total_lose > 0 ? GameUtils.getFeeAmount(cuoc.total_lose, ratioConfig.fee) : 0;
                            const total_win = cuoc.total_lose > 0 ? cuoc.total_lose - total_fee : 0;
                            const total_win_no_fee = cuoc.total_lose > 0 ? cuoc.total_lose : 0;
                            const total_lose = cuoc.total_win > 0 ? cuoc.total_bet * ratio.win : 0;

                            contractorReport.total_bet += cuoc.total_bet;
                            contractorReport.total_win += total_win;
                            contractorReport.total_win_no_fee += total_win_no_fee;
                            contractorReport.total_lose += total_lose;
                            contractorReport.total_fee += total_fee;

                            contractorReport.bet_door[cuoc.bet_door].total_bet += cuoc.total_bet;
                            contractorReport.bet_door[cuoc.bet_door].total_win += total_win;
                            contractorReport.bet_door[cuoc.bet_door].total_lose += total_lose;
                            contractorReport.bet_door[cuoc.bet_door].total_fee += total_fee;

                            const contractorBetOrder = {
                                   room_code: cuoc.room_code,
                                   is_bot: cuoc.is_bot,
                                   session: cuoc.session,
                                   contractor_uid: ROOM.contractor.info.id,
                                   contractor_username: ROOM.contractor.info.username,
                                   uid: cuoc.uid,
                                   username: cuoc.username,
                                   bet_order_id: cuoc.id,
                                   bet_door: cuoc.bet_door,
                                   total_bet: cuoc.total_bet, // số tiền cược của người chơi
                                   total_refurn: cuoc.total_refurn, // số tiền hoàn trả
                                   total_win, // số tiền thắng của người thầu con vị
                                   total_lose, // số tiền thua của người thầu con vị
                                   total_fee, // số tiền phí của người thầu con vị
                                   is_win: total_win > 0, // có thắng hay không
                                   paid: true, // đã thanh toán hay chưa
                            };
                            contractorReport.bet_order.push(contractorBetOrder);

                            return contractorBetOrder;
                     }),
              ).then(
                     async function (arrayOfResults) {
                            await GameXocdiaContractorBetOrderModel.bulkCreate(arrayOfResults, {
                                   ignoreDuplicate: true,
                            });

                            // fix lại tiền của người thầu vị nếu như người thầu vị cố tính tự cược vào ô vị khi đang làm thầu vị

                            // số tiền khấu trừ nếu người thầu vị cố tính tự cược vào ô vị khi đang làm thầu vị
                            let balanceDeduction = 0;

                            arrayOfResults.forEach(function (cuoc) {
                                   if (!cuoc.is_win && cuoc.total_lose > 0) {
                                          if (
                                                 ROOM.contractor.info &&
                                                 ROOM.owner.info &&
                                                 ROOM.owner.info.id == ROOM.contractor.info.id
                                          ) {
                                                 if (
                                                        cuoc.uid == ROOM.contractor.info.id &&
                                                        cuoc.uid == ROOM.owner.info.id
                                                 ) {
                                                        // console.log("cuoc.1");
                                                        // không đền bù vì đã đền bù từ trước khi gọi hàm này
                                                        // balanceDeduction += cuoc.total_bet - GameUtils.getFeeAmount(cuoc.total_bet, ratioConfig.fee);
                                                 }
                                          } else {
                                                 if (cuoc.uid == ROOM.contractor.info.id) {
                                                        // console.log("cuoc.2");
                                                        balanceDeduction +=
                                                               cuoc.total_lose -
                                                               GameUtils.getFeeAmount(cuoc.total_lose, ratioConfig.fee);
                                                 }
                                          }
                                   }
                            });
                     }.bind(this),
              );
              // assign lại thông tin thầu vị
              contractorReport.contractor = paymentPaid["contractor"];
              paymentPaid["contractor_report"] = contractorReport;

              return contractorReport;
       },
       PaymentRefurnBetWinHigh: async (ROOM, object_refurn_9_10) => {
              /***
               * nếu các bản ghi cược này từ phòng public thì số dư thắng thua cuả người chơi
               * là từ số dư chính
               */
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     await Promise.all(
                            Object.keys(object_refurn_9_10).map(async function (uid) {
                                   const total_refurn = object_refurn_9_10[uid].total_refurn; // tổng số tiền hoàn trả
                                   const bet_door = object_refurn_9_10[uid].bet_door; // danh sách các cửa cược được hoàn trả

                                   const user = await AppUserModel.findOne({
                                          where: { id: uid },
                                          attributes: ["id", "username", "balance"],
                                   });
                                   if (user) {
                                          // xử lý tạo danh sách biến động số dư. (lúc này chưa cộng số dư thực tế)
                                          // Tạo biến động số dư cho từng cửa cược
                                          let tempBalance = user.balance; // Số dư ban đầu
                                          for (const betDoor of bet_door) {
                                                 const beforeBalance = tempBalance;
                                                 tempBalance += betDoor.amount; // Cộng dồn số dư tạm thời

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
                                                        betDoor.amount,
                                                        beforeBalance,
                                                        tempBalance,
                                                        `Hoàn cược cửa ${betDoor.bet_door_text} ${UTIL.numberWithCommas(betDoor.amount)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          }

                                          // xử lý cộng tiền một lần theo tổng số tiền hoàn trả.

                                          user.balance += total_refurn;
                                          await user.save();
                                          GameXocdiaUserModel.increment("total_refurn", {
                                                 by: total_refurn,
                                                 where: { uid },
                                          });
                                   } else {
                                          console.log(`Không tìm thấy người dùng có ID: ${uid}`);
                                   }
                            }),
                     );
              }

              /***
               * nếu các bản ghi cược này từ phòng private thì số dư thắng thua cuả người chơi
               * là từ số dư riêng được cấp cho phòng được lưu trong bảng khác
               */
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     await Promise.all(
                            Object.keys(object_refurn_9_10).map(async (uid) => {
                                   const total_refurn = object_refurn_9_10[uid].total_refurn; // tổng số tiền hoàn trả
                                   const bet_door = object_refurn_9_10[uid].bet_door; // danh sách các cửa cược được hoàn trả

                                   const user = await GameXocdiaPrivateRoomUserModel.findOne({
                                          where: {
                                                 room_code: ROOM.roomCode,
                                                 uid,
                                          },
                                          attributes: ["id", "username", "balance", "total_refurn"],
                                   });
                                   if (user) {
                                          // xử lý tạo danh sách biến động số dư. (lúc này chưa cộng số dư thực tế)
                                          // Tạo biến động số dư cho từng cửa cược
                                          let tempBalance = user.balance; // Số dư ban đầu
                                          for (const betDoor of bet_door) {
                                                 const beforeBalance = tempBalance;
                                                 tempBalance += betDoor.amount; // Cộng dồn số dư tạm thời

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
                                                        betDoor.amount,
                                                        beforeBalance,
                                                        tempBalance,
                                                        `Hoàn cược cửa ${betDoor.bet_door_text} ${UTIL.numberWithCommas(betDoor.amount)} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          }

                                          // xử lý cộng tiền một lần theo tổng số tiền hoàn trả.
                                          user.balance += total_refurn;
                                          user.total_refurn += total_refurn;
                                          await user.save();
                                   } else {
                                          console.log(`Không tìm thấy người dùng có ID: ${uid}`);
                                   }
                            }),
                     );
              }
       },
       PaymentSession: async (ROOM, Session) => {
              const GAME = GAMES.XOCDIA;
              const GameUtils = GAME.UTIL;

              let paymentPaid = {
                     listBetPaid: [],
                     total_bet: 0,
                     total_win: 0,
                     total_lose: 0,
                     total_refurn: 0,
                     total_refurn_9_10: 0,
                     object_refurn_9_10: {},
                     owner: null,
                     contractor: null,
                     contractor_report: null,
              };

              if (!ROOM || !Session) return paymentPaid;

              if (ROOM.owner.info !== null) {
                     paymentPaid["owner"] = {
                            is_win: false,
                            amount: 0,
                            before_balance: ROOM.owner.info.balance,
                            after_balance: ROOM.owner.info.balance,
                            info: ROOM.owner.info,
                     };
              }

              let sortOrder = [];

              if (ROOM.contractor.info !== null) {
                     paymentPaid["contractor"] = {
                            is_win: false,
                            amount: 0,
                            before_balance: ROOM.contractor.info.balance,
                            after_balance: ROOM.contractor.info.balance,
                            info: ROOM.contractor.info,
                     };
                     sortOrder.push([
                            sequelize.literal(`CASE WHEN uid = ${ROOM.contractor.info.id} THEN 0 ELSE 1 END`), // Đưa uid contractor lên đầu
                            "ASC", // Sắp xếp theo thứ tự ưu tiên
                     ]);
              }

              const [ratioConfig, listBetOrders] = await Promise.all([
                     GameXocdiaRatioConfigModel.findOne({
                            where: {
                                   room_code: Session.room_code,
                                   session: Session.session,
                            },
                     }),
                     GameXocdiaBetOrderModel.findAll({
                            where: {
                                   room_code: Session.room_code,
                                   session: Session.session,
                                   paid: GameXocdiaBetOrderModel.PAID_ENUM.FALSE,
                            },
                            order: sortOrder,
                     }),
              ]);

              if (!ratioConfig) return paymentPaid;

              let gameChan = 0; // Là chẵn
              Session.result.forEach((dice) => (dice ? gameChan++ : gameChan));
              let red = gameChan; // full đỏ
              let white = 4 - gameChan; // full trắng
              let red3 = red == 3; // 3 đỏ
              let red4 = red == 4; // 4 đỏ
              let white3 = white == 3; // 3 trắng
              let white4 = white == 4; // 4 trắng

              gameChan = !(gameChan % 2); // game là chẵn hay lẻ

              // người chơi
              let total_bet = 0;
              let total_refurn = 0;
              let total_refurn_9_10 = 0;
              let total_win = 0;
              let total_lose = 0;
              let total_fee = 0;

              let object_refurn_9_10 = {}; // lưu trữ số tiền hoàn trả các mã cược cửa 9:10

              // nhà thầu con vị
              let total_contractor_bet = 0;
              let total_contractor_win = 0;
              let total_contractor_lose = 0;
              let total_contractor_profit = 0;

              // console.log(JSON.stringify(listBetOrders));

              /**
               * Xử lý thắng thua cho bản các bản ghi cược và trả lại dữ liệu thắng hay thua (chưa cập nhật tiền )
               */
              const payment = await Promise.all(
                     listBetOrders.map(
                            async function (cuoc) {
                                   // nhà cái
                                   let TOTAL_BET = 0;
                                   let TOTAL_WIN = 0; // Tổng tiền thắng
                                   let TOTAL_LOSE = 0; // Số tiền thua
                                   let TOTAL_REFURN_9_10 = 0; // Số tiền hoàn trả cửa 9:10
                                   let TOTAL_FEE = 0; // Số tiền phế

                                   // nhà thầu con vị
                                   let TOTAL_CONTRACTOR_BET = 0;
                                   let TOTAL_CONTRACTOR_WIN = 0;
                                   let TOTAL_CONTRACTOR_LOSE = 0;
                                   let TOTAL_CONTRACTOR_PROFIT = 0;
                                   let TOTAL_PLAYER_WIN = 0;
                                   let TOTAL_PLAYER_LOSE = 0;
                                   let TOTAL_PLAYER_FEE = 0;

                                   // xocxocUser.total_bet = TongDat;

                                   // hoàn này đã hoàn khi cân cửa, chỉ các cửa ngoài con vị mới được cân nhau nên không tính vào các con vị
                                   total_refurn += cuoc.total_refurn;

                                   // Cược Chẵn
                                   if (cuoc.even > 0) {
                                          TOTAL_BET += cuoc.even;
                                          if (gameChan) {
                                                 TOTAL_WIN += calculateWinningsWithFee(
                                                        cuoc.even,
                                                        ratioConfig.even.bet,
                                                        ratioConfig.even.win,
                                                        ratioConfig.fee,
                                                 ).return;
                                                 cuoc.total_fee = getFeeAmount(cuoc.even, ratioConfig.fee);
                                                 TOTAL_FEE += cuoc.total_fee;
                                          }
                                          if (!gameChan) TOTAL_LOSE += cuoc.even;
                                   }
                                   // Cược Lẻ
                                   if (cuoc.odd > 0) {
                                          TOTAL_BET += cuoc.odd;
                                          if (!gameChan) {
                                                 TOTAL_WIN += calculateWinningsWithFee(
                                                        cuoc.odd,
                                                        ratioConfig.odd.bet,
                                                        ratioConfig.odd.win,
                                                        ratioConfig.fee,
                                                 ).return;
                                                 cuoc.total_fee = getFeeAmount(cuoc.odd, ratioConfig.fee);
                                                 TOTAL_FEE += cuoc.total_fee;
                                          }
                                          if (gameChan) TOTAL_LOSE += cuoc.odd;
                                   }

                                   // 10:9 Thắng => Nếu cược 10k(Tức 10 phần) mà thắng thì ăn 9k(Tức 9 phần) - % phế = Thực nhận
                                   // 10:9 Thua => Nếu cược 10k(Tức 10 phần) mà thua thì mất 10k(Tức 10 phần)
                                   if (cuoc.even_low > 0) {
                                          if (gameChan) {
                                                 const winPartAmount = calculatePercentage(
                                                        ratioConfig.even_low.win,
                                                        cuoc.even_low,
                                                 ); // 9k
                                                 const feeAmount = getFeeAmount(winPartAmount, ratioConfig.fee); // 0.180k
                                                 const netAmount = winPartAmount - feeAmount; // 8.82k
                                                 const winAmount = cuoc.even_low + netAmount; // 18.82k
                                                 TOTAL_WIN += winAmount;
                                                 cuoc.total_fee = feeAmount;
                                                 TOTAL_FEE += cuoc.total_fee;
                                          }
                                          if (!gameChan) {
                                                 TOTAL_LOSE += cuoc.even_low;
                                          }
                                          TOTAL_BET += cuoc.even_low;
                                   }
                                   if (cuoc.odd_low > 0) {
                                          if (!gameChan) {
                                                 const winPartAmount = calculatePercentage(
                                                        ratioConfig.odd_low.win,
                                                        cuoc.odd_low,
                                                 ); // 9k
                                                 const feeAmount = getFeeAmount(winPartAmount, ratioConfig.fee); // 0.180k
                                                 const netAmount = winPartAmount - feeAmount; // 8.82k
                                                 const winAmount = cuoc.odd_low + netAmount; // 18.82k
                                                 TOTAL_WIN += winAmount;
                                                 cuoc.total_fee = feeAmount;
                                                 TOTAL_FEE += cuoc.total_fee;
                                          }
                                          if (gameChan) {
                                                 TOTAL_LOSE += cuoc.odd_low;
                                          }
                                          TOTAL_BET += cuoc.odd_low;
                                   }

                                   // 9:10 Thắng => Khách đánh 1 triệu 9:10 , thì tiền thắng sẽ là 1t9 - 20k ( phí ) = 1t880   ( gốc 900 + 1tr tiền được ) còn lại 100k thừa ở gốc vẫn phải hoàn trả về khách .
                                   // 9:10 Thua => Nếu cược 10k(Tức 10 phần) mà thua thì hoàn lại 1k(Tức 1 phần) và mất 9k(Tức 9 phần)
                                   if (cuoc.even_high > 0) {
                                          // gắn lại tiền cược bằng 9 phần tiền cược gốc
                                          const betRealAmount = cuoc.even_high; // 1m
                                          cuoc.even_high = calculatePercentage(
                                                 ratioConfig.even_high.bet,
                                                 betRealAmount,
                                          ); // 900k
                                          const refurnAmount = betRealAmount - cuoc.even_high; // 100k
                                          cuoc.total_refurn += refurnAmount;

                                          TOTAL_REFURN_9_10 += refurnAmount;

                                          if (!object_refurn_9_10[cuoc.uid]) {
                                                 object_refurn_9_10[cuoc.uid] = {
                                                        total_refurn: 0,
                                                        bet_door: [],
                                                 };
                                          }

                                          object_refurn_9_10[cuoc.uid].total_refurn += refurnAmount;
                                          object_refurn_9_10[cuoc.uid].bet_door.push({
                                                 bet_door: "even_high",
                                                 bet_door_text: "Chẵn 9:10",
                                                 amount: refurnAmount,
                                          });

                                          if (gameChan) {
                                                 const winPartAmount = calculatePercentage(
                                                        ratioConfig.even_high.win,
                                                        betRealAmount,
                                                 ); // 1m win
                                                 const feeAmount = getFeeAmount(winPartAmount, ratioConfig.fee); // 2% của 1m = 20k
                                                 const netAmount = winPartAmount - feeAmount; // 980k
                                                 const winAmount = cuoc.even_high + netAmount; // 1880k
                                                 TOTAL_WIN += winAmount;
                                                 cuoc.total_fee = feeAmount;
                                                 TOTAL_FEE += cuoc.total_fee;
                                          }
                                          if (!gameChan) {
                                                 TOTAL_LOSE += cuoc.even_high;
                                          }
                                          TOTAL_BET += cuoc.even_high;
                                   }

                                   if (cuoc.odd_high > 0) {
                                          // gắn lại tiền cược bằng 9 phần tiền cược gốc
                                          const betRealAmount = cuoc.odd_high;
                                          cuoc.odd_high = calculatePercentage(ratioConfig.odd_high.bet, betRealAmount);
                                          const refurnAmount = betRealAmount - cuoc.odd_high;
                                          cuoc.total_refurn += refurnAmount;

                                          TOTAL_REFURN_9_10 += refurnAmount;

                                          if (!object_refurn_9_10[cuoc.uid]) {
                                                 object_refurn_9_10[cuoc.uid] = {
                                                        total_refurn: 0,
                                                        bet_door: [],
                                                 };
                                          }

                                          object_refurn_9_10[cuoc.uid].total_refurn += refurnAmount;
                                          object_refurn_9_10[cuoc.uid].bet_door.push({
                                                 bet_door: "odd_high",
                                                 bet_door_text: "Lẻ 9:10",
                                                 amount: refurnAmount,
                                          });

                                          if (!gameChan) {
                                                 const winPartAmount = calculatePercentage(
                                                        ratioConfig.odd_high.win,
                                                        betRealAmount,
                                                 ); // 1m win
                                                 const feeAmount = getFeeAmount(winPartAmount, ratioConfig.fee); // 2% của 1m = 20k
                                                 const netAmount = winPartAmount - feeAmount; // 980k
                                                 const winAmount = cuoc.odd_high + netAmount; // 1880k
                                                 TOTAL_WIN += winAmount;
                                                 cuoc.total_fee = feeAmount;
                                                 TOTAL_FEE += cuoc.total_fee;
                                          }
                                          if (gameChan) {
                                                 TOTAL_LOSE += cuoc.odd_high;
                                          }
                                          TOTAL_BET += cuoc.odd_high;
                                   }

                                   const processChildBet = (flag, betAmount, ratio) => {
                                          if (betAmount <= 0) return;
                                          // const winAmount = calculateWinningsWithFee(betAmount, ratio.bet, ratio.win, ratioConfig.fee).return;
                                          const winAmount = betAmount + betAmount * ratio.win; // 1100k

                                          const feeAmount = getFeeAmount(betAmount * ratio.win, ratioConfig.fee); // 20k

                                          const netAmount = winAmount - feeAmount; // 1080k

                                          if (ROOM.contractor.info !== null) {
                                                 TOTAL_CONTRACTOR_BET += betAmount;
                                                 if (flag) {
                                                        TOTAL_CONTRACTOR_LOSE += betAmount * ratio.win; // contractor trả tiền nếu người chơi thắng = -1m
                                                        TOTAL_PLAYER_WIN += netAmount;
                                                        cuoc.total_fee = feeAmount;
                                                        TOTAL_FEE += cuoc.total_fee;
                                                 } else {
                                                        TOTAL_CONTRACTOR_WIN +=
                                                               betAmount - getFeeAmount(betAmount, ratioConfig.fee); // contractor ăn tiền nếu người chơi thua
                                                        TOTAL_PLAYER_LOSE += betAmount;
                                                 }
                                                 TOTAL_CONTRACTOR_PROFIT +=
                                                        TOTAL_CONTRACTOR_WIN - TOTAL_CONTRACTOR_LOSE; //
                                          } else {
                                                 TOTAL_BET += betAmount;
                                                 if (flag) {
                                                        TOTAL_WIN += netAmount;
                                                        cuoc.total_fee = feeAmount;
                                                        TOTAL_FEE += cuoc.total_fee;
                                                 } else {
                                                        TOTAL_LOSE += betAmount;
                                                 }
                                          }
                                   };

                                   processChildBet(red3, cuoc.red3, ratioConfig.red3);
                                   processChildBet(red4, cuoc.red4, ratioConfig.red4);
                                   processChildBet(white3, cuoc.white3, ratioConfig.white3);
                                   processChildBet(white4, cuoc.white4, ratioConfig.white4);

                                   // nhà cái
                                   total_bet += TOTAL_BET;
                                   total_win += TOTAL_WIN;
                                   total_lose += TOTAL_LOSE;
                                   total_refurn_9_10 += TOTAL_REFURN_9_10;

                                   // nhà thầu vị
                                   total_contractor_bet += TOTAL_CONTRACTOR_BET;
                                   total_contractor_win += TOTAL_CONTRACTOR_WIN; // 980k
                                   total_contractor_lose += TOTAL_CONTRACTOR_LOSE; // -1m
                                   total_contractor_profit += TOTAL_CONTRACTOR_PROFIT;

                                   cuoc.paid = GameXocdiaBetOrderModel.PAID_ENUM.TRUE;
                                   cuoc.total_win = TOTAL_WIN + TOTAL_PLAYER_WIN;
                                   cuoc.total_lose = TOTAL_LOSE + TOTAL_PLAYER_LOSE;
                                   cuoc.is_win = TOTAL_WIN > 0 || TOTAL_CONTRACTOR_LOSE > 0 ? true : false;

                                   cuoc.save();

                                   const betOrderPayment = {
                                          is_bot: cuoc.is_bot,
                                          uid: cuoc.uid,
                                          username: cuoc.username,
                                          // is_win: cuoc.is_win,
                                          // amount: (cuoc.total_win > 0) ? cuoc.total_win : cuoc.total_bet,
                                          total_win: cuoc.total_win,
                                          total_lose: cuoc.total_lose,
                                   };
                                   return betOrderPayment;
                            }.bind(this),
                     ),
              ).then(
                     async function (arrayOfResults) {
                            // cập nhật số tiền hoàn trả các mã cược cửa 9:10
                            await module.exports.PaymentRefurnBetWinHigh(ROOM, object_refurn_9_10);

                            // cập nhật tiền cho người dùng
                            const aggregated = aggregateBetResults(arrayOfResults);
                            paymentPaid.listBetPaid = aggregated;
                            await module.exports.PaymentBetOrder(ROOM, paymentPaid.listBetPaid);
                     }.bind(this),
              );

              paymentPaid["total_bet"] = total_bet;
              paymentPaid["total_win"] = total_win;
              paymentPaid["total_lose"] = total_lose;
              paymentPaid["total_refurn"] = total_refurn;
              paymentPaid["total_refurn_9_10"] = total_refurn_9_10;
              paymentPaid["object_refurn_9_10"] = object_refurn_9_10;

              paymentPaid["total_contractor_bet"] = total_contractor_bet;
              paymentPaid["total_contractor_win"] = total_contractor_win;
              paymentPaid["total_contractor_lose"] = total_contractor_lose;

              Session.total_bet = total_bet;
              Session.total_win = total_win;
              Session.total_lose = total_lose;
              Session.total_refurn = total_refurn;

              Session.total_contractor_bet = total_contractor_bet;
              Session.total_contractor_win = total_contractor_win; // 980k
              Session.total_contractor_lose = total_contractor_lose; // -1m

              Session.completed = GameXocdiaSessionModel.COMPLETED_ENUM.TRUE;

              let updateTask = [];

              updateTask.push(Session.save());

              // nếu có người chơi làm thầu vị
              if (ROOM.contractor.info !== null) {
                     updateTask.push(
                            (async () => {
                                   // đối với phòng public
                                   if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                                          const PublicRoomContractor = await AppUserModel.findOne({
                                                 where: {
                                                        id: ROOM.contractor.info.id,
                                                 },
                                                 attributes: ["id", "username", "balance"],
                                          });
                                          if (!PublicRoomContractor) return true;

                                          const beforeBalance = Number(PublicRoomContractor.balance) || 0;

                                          if (total_contractor_profit < 0) {
                                                 // Nếu owner thua, giới hạn số tiền bị trừ
                                                 let maxLoss = -beforeBalance; // Số tiền tối đa có thể bị trừ
                                                 let balanceDeducted = Math.max(total_contractor_profit, maxLoss);

                                                 PublicRoomContractor.balance += balanceDeducted;
                                                 const afterBalance = PublicRoomContractor.balance;

                                                 AppUserBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        PublicRoomContractor.id,
                                                        PublicRoomContractor.username,
                                                        AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                                        AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM
                                                               .GAME_CONTRACTOR_LOSE,
                                                        AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
                                                        AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        Math.abs(balanceDeducted),
                                                        beforeBalance,
                                                        afterBalance,
                                                        `Thua thầu vị ${UTIL.numberWithCommas(Math.abs(balanceDeducted))} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          } else if (total_contractor_profit > 0) {
                                                 // Nếu owner thắng, cộng tiền vào balance
                                                 PublicRoomContractor.balance += total_contractor_profit;
                                                 const afterBalance = PublicRoomContractor.balance;

                                                 AppUserBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        PublicRoomContractor.id,
                                                        PublicRoomContractor.username,
                                                        AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM
                                                               .GAME_CONTRACTOR_WIN,
                                                        AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
                                                        AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        Math.abs(total_contractor_profit),
                                                        beforeBalance,
                                                        afterBalance,
                                                        `Thắng thầu vị ${UTIL.numberWithCommas(Math.abs(total_contractor_profit))} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          }

                                          // Đảm bảo balance không bị NaN hoặc undefined
                                          ROOM.contractor.info.balance = Math.max(PublicRoomContractor.balance, 0);

                                          await PublicRoomContractor.save();

                                          paymentPaid["contractor"] = {
                                                 is_win: total_contractor_profit <= 0 ? false : true,
                                                 amount: Math.abs(total_contractor_profit), // -1m
                                                 before_balance: ROOM.contractor.start_balance,
                                                 after_balance: ROOM.contractor.info.balance,
                                                 info: ROOM.contractor.info,
                                          };
                                   }

                                   // đối với phòng private
                                   if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                                          const PrivateRoomContractor = await GameXocdiaPrivateRoomUserModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        uid: ROOM.contractor.info.id,
                                                 },
                                          });
                                          if (!PrivateRoomContractor) return true;

                                          const beforeBalance = Number(PrivateRoomContractor.balance) || 0;

                                          if (total_contractor_profit < 0) {
                                                 // Nếu owner thua, giới hạn số tiền bị trừ
                                                 let maxLoss = -beforeBalance; // Số tiền tối đa có thể bị trừ
                                                 let balanceDeducted = Math.max(total_contractor_profit, maxLoss);

                                                 PrivateRoomContractor.balance += balanceDeducted;
                                                 const afterBalance = PrivateRoomContractor.balance;

                                                 GameXocdiaBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        PrivateRoomContractor.id,
                                                        PrivateRoomContractor.username,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM
                                                               .GAME_CONTRACTOR_LOSE,
                                                        Math.abs(balanceDeducted),
                                                        beforeBalance,
                                                        afterBalance,
                                                        `Thua thầu vị ${UTIL.numberWithCommas(Math.abs(balanceDeducted))} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          } else if (total_contractor_profit > 0) {
                                                 // Nếu contractor thắng, cộng tiền vào balance
                                                 PrivateRoomContractor.balance += total_contractor_profit;
                                                 const afterBalance = PrivateRoomContractor.balance;

                                                 GameXocdiaBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        PrivateRoomContractor.id,
                                                        PrivateRoomContractor.username,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM
                                                               .GAME_CONTRACTOR_WIN,
                                                        Math.abs(total_contractor_profit),
                                                        beforeBalance,
                                                        afterBalance,
                                                        `Thắng thầu vị ${UTIL.numberWithCommas(Math.abs(total_contractor_profit))} phòng ${ROOM.roomCode} phiên ${ROOM.session}`,
                                                 );
                                          }

                                          // Đảm bảo balance không bị NaN hoặc undefined
                                          ROOM.contractor.info.balance = Math.max(PrivateRoomContractor.balance, 0);

                                          await PrivateRoomContractor.save();

                                          paymentPaid["contractor"] = {
                                                 is_win: total_contractor_profit <= 0 ? false : true,
                                                 amount: Math.abs(total_contractor_profit),
                                                 before_balance: ROOM.contractor.start_balance,
                                                 after_balance: ROOM.contractor.info.balance,
                                                 info: ROOM.contractor.info,
                                          };
                                   }
                                   // cập nhật lịch sử cược của thầu vị
                                   updateTask.push(
                                          module.exports.PaymentContractorBetOrder(
                                                 ROOM,
                                                 Session,
                                                 ratioConfig,
                                                 paymentPaid,
                                          ),
                                   );

                                   return true;
                            })(),
                     );
              }

              // tính toán lại tiền thắng thực tế
              module.exports.PaymentCalculateWinReal(ROOM, Session);

              // xử lý đồng thời
              const taskResult = await Promise.all(updateTask);

              return paymentPaid;
       },
       sendWinLoseStatus: async function (ROOM, Session) {
              const betOrderResults = await GameXocdiaBetOrderModel.findAll({
                     where: {
                            room_code: Session.room_code,
                            session: Session.session,
                            paid: GameXocdiaBetOrderModel.PAID_ENUM.TRUE,
                     },
              });
              if (betOrderResults.length > 0) {
                     let winloseList = {};
                     await Promise.all(
                            betOrderResults.map(async function (betOrder) {
                                   if (!betOrder.uid) return;

                                   if (!winloseList[betOrder.uid]) {
                                          winloseList[betOrder.uid] = {
                                                 total_bet: 0,
                                                 total_win: 0,
                                                 total_lose: 0,
                                                 total_refurn: 0,
                                          };
                                   }
                                   winloseList[betOrder.uid].total_bet += betOrder[betOrder.bet_door];
                                   winloseList[betOrder.uid].total_win += betOrder.total_win_real;
                                   winloseList[betOrder.uid].total_lose += betOrder.total_lose;
                                   winloseList[betOrder.uid].total_refurn += betOrder.total_refurn;
                            }),
                     );

                     for (const [uid, profit] of Object.entries(winloseList)) {
                            if (MAIN_SOCKET.UTIL.isOnline(uid, ROOM.players)) {
                                   MAIN_SOCKET.UTIL.emitTo(
                                          uid,
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        status: {
                                                               total_bet: profit.total_bet,
                                                               total_win: profit.total_win,
                                                               total_lose: profit.total_lose,
                                                               total_refurn: profit.total_refurn,
                                                        },
                                                 }),
                                          ),
                                          ROOM.players,
                                   );
                            }
                     }
              }
       },
};
