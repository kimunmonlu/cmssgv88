const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const SICBO_ENUM = require("@Utils/contanst/game/sicbo");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboRatioConfigModel } = require("@Models/game/sicbo/sicbo_ratio_config.model");
const { GameSicboPrivateRoomUserModel } = require("@Models/game/sicbo/sicbo_private_room_user.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameSicboUserModel } = require("@Models/game/sicbo/sicbo_user.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameSicboBalanceFluctModel } = require("@Models/game/sicbo/sicbo_balance_fluct.model");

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

const GameUtils = GAMES.SICBO.UTIL;

module.exports = {
       PaymentCalculateWinReal: async (ROOM, Session) => {
              const betOrderResults = await GameSicboBetOrderModel.findAll({
                     where: {
                            room_code: Session.room_code,
                            session: Session.session,
                            paid: GameSicboBetOrderModel.PAID_ENUM.TRUE,
                     },
              });

              // tính toán lại tiền thắng thực tế
              if (betOrderResults.length > 0) {
                     await Promise.all(
                            betOrderResults.map(async function (betOrder) {
                                   if (betOrder.total_win > 0) {
                                          // Tính total_win_real = total_win - total_bet cho tất cả cửa cược
                                          betOrder.total_win_real = betOrder.total_win - betOrder.total_bet;
                                          await betOrder.save();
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
              if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     return await Promise.all(
                            betOrderResults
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
                                                        GameSicboUserModel.increment(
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
                                                               AppUserBalanceFluctModel.GAME_NAME.SICBO,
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
              if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     return await Promise.all(
                            betOrderResults
                                   .map(async function (result) {
                                          const user = await GameSicboPrivateRoomUserModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        uid: result.uid,
                                                 },
                                          });
                                          if (user) {
                                                 const beforeBalance = user.balance;
                                                 // Chỉ cộng tiền thắng, không trừ tiền thua vì đã trừ khi cược rồi
                                                 user.balance += result.total_win;
                                                 user.total_win += result.total_win;
                                                 user.total_lose += result.total_lose; // Chỉ cập nhật thống kê, không ảnh hưởng balance
                                                 const afterBalance = user.balance;
                                                 await user.save();

                                                 if (result.total_win > 0) {
                                                        await GameSicboBalanceFluctModel.createBalaceFluct(
                                                               null,
                                                               null,
                                                               ROOM.roomCode,
                                                               ROOM.session,
                                                               user.id,
                                                               user.username,
                                                               GameSicboBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM
                                                                      .PLUS,
                                                               GameSicboBalanceFluctModel.TRANSACTION_TYPE_ENUM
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
              const GAME = GAMES.SICBO;
              const GameUtils = GAME.UTIL;
              if (ROOM.contractor.info == null) return true;

              // Lấy tất cả các cửa cược có thể có thầu vị (loại trừ Tài/Xỉu)
              const allDoors = Object.values(SICBO_ENUM.DOOR_ENUM);
              const contractorDoors = allDoors.filter(door =>
                     door !== SICBO_ENUM.DOOR_ENUM.SMALL &&
                     door !== SICBO_ENUM.DOOR_ENUM.BIG
              );

              const listBetOrders = await GameSicboBetOrderModel.findAll({
                     where: {
                            room_code: Session.room_code,
                            session: Session.session,
                            paid: GameSicboBetOrderModel.PAID_ENUM.TRUE,
                            bet_door: {
                                   [Op.in]: contractorDoors,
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

                     bet_door: {},

                     bet_order: [],

                     total_bet: 0,
                     total_win: 0,
                     total_win_no_fee: 0,
                     total_lose: 0,
                     total_fee: 0,
              };

              // Khởi tạo bet_door cho các cửa thầu vị (loại trừ Tài/Xỉu)
              contractorDoors.forEach(door => {
                     contractorReport.bet_door[door] = {
                            total_bet: 0,
                            total_win: 0,
                            total_win_no_fee: 0,
                            total_lose: 0,
                            total_fee: 0,
                     };
              });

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
                            await GameSicboContractorBetOrderModel.bulkCreate(arrayOfResults, {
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
       PaymentSession: async (ROOM, Session) => {
              const GAME = GAMES.SICBO;
              const GameUtils = GAME.UTIL;

              let paymentPaid = {
                     listBetPaid: [],
                     total_bet: 0,
                     total_win: 0,
                     total_lose: 0,
                     total_refurn: 0,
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
                     GameSicboRatioConfigModel.findOne({
                            where: {
                                   room_code: Session.room_code,
                                   session: Session.session,
                            },
                     }),
                     GameSicboBetOrderModel.findAll({
                            where: {
                                   room_code: Session.room_code,
                                   session: Session.session,
                                   paid: GameSicboBetOrderModel.PAID_ENUM.FALSE,
                            },
                            order: sortOrder,
                     }),
              ]);

              if (!ratioConfig) return paymentPaid;

              // Tính tổng điểm từ kết quả 3 xúc xắc
              const total = Session.result.reduce((sum, value) => sum + value, 0);
              const isBig = total > 10; // Tài (11-17) hoặc Xỉu (4-10)
              const isSmall = total <= 10;

              // Đếm số lần xuất hiện của mỗi số
              const counts = {};
              Session.result.forEach(value => {
                     counts[value] = (counts[value] || 0) + 1;
              });

              // Kiểm tra Triple
              let isTriple = false;
              let tripleNumber = null;
              for (const [number, count] of Object.entries(counts)) {
                     if (count === 3) {
                            isTriple = true;
                            tripleNumber = parseInt(number);
                            break;
                     }
              }

              // Kiểm tra Double
              const doubleNumbers = [];
              for (const [number, count] of Object.entries(counts)) {
                     if (count >= 2) {
                            doubleNumbers.push(parseInt(number));
                     }
              }

              // Lấy các số đơn
              const singleNumbers = [...new Set(Session.result)];

              // Tạo cặp số từ các số đơn
              const pairs = [];
              for (let i = 0; i < singleNumbers.length; i++) {
                     for (let j = i + 1; j < singleNumbers.length; j++) {
                            const num1 = singleNumbers[i];
                            const num2 = singleNumbers[j];
                            pairs.push([Math.min(num1, num2), Math.max(num1, num2)]);
                     }
              }

              // người chơi
              let total_bet = 0;
              let total_refurn = 0;
              let total_win = 0;
              let total_lose = 0;
              let total_fee = 0;

              // nhà thầu con vị
              let total_contractor_bet = 0;
              let total_contractor_win = 0;
              let total_contractor_lose = 0;
              let total_contractor_profit = 0;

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
                                   let TOTAL_FEE = 0; // Số tiền phế

                                   // nhà thầu con vị
                                   let TOTAL_CONTRACTOR_BET = 0;
                                   let TOTAL_CONTRACTOR_WIN = 0;
                                   let TOTAL_CONTRACTOR_LOSE = 0;
                                   let TOTAL_CONTRACTOR_PROFIT = 0;
                                   let TOTAL_PLAYER_WIN = 0;
                                   let TOTAL_PLAYER_LOSE = 0;
                                   let TOTAL_PLAYER_FEE = 0;

                                   // Xử lý từng cửa cược
                                   const processBet = (doorName, betAmount, isWin) => {
                                          if (betAmount <= 0) return;

                                          const ratio = ratioConfig[doorName];
                                          if (!ratio) return;

                                          const winAmount = betAmount + betAmount * ratio.win;
                                          const feeAmount = getFeeAmount(betAmount * ratio.win, ratioConfig.fee);
                                          const netAmount = winAmount - feeAmount;

                                          // Kiểm tra nếu là cửa Tài/Xỉu
                                          const isSmallBigDoor = doorName === SICBO_ENUM.DOOR_ENUM.SMALL || doorName === SICBO_ENUM.DOOR_ENUM.BIG;

                                          if (ROOM.contractor.info !== null && !isSmallBigDoor) {
                                                 // Thầu vị chỉ xử lý các cửa khác ngoài Tài/Xỉu
                                                 TOTAL_CONTRACTOR_BET += betAmount;
                                                 if (isWin) {
                                                        TOTAL_CONTRACTOR_LOSE += betAmount * ratio.win;
                                                        TOTAL_PLAYER_WIN += netAmount;
                                                        cuoc.total_fee = feeAmount;
                                                        TOTAL_FEE += cuoc.total_fee;
                                                 } else {
                                                        TOTAL_CONTRACTOR_WIN += betAmount - getFeeAmount(betAmount, ratioConfig.fee);
                                                        TOTAL_PLAYER_LOSE += betAmount;
                                                 }
                                                 TOTAL_CONTRACTOR_PROFIT += TOTAL_CONTRACTOR_WIN - TOTAL_CONTRACTOR_LOSE;
                                          } else {
                                                 // Nhà cái xử lý tất cả cửa (bao gồm Tài/Xỉu)
                                                 TOTAL_BET += betAmount;
                                                 if (isWin) {
                                                        TOTAL_WIN += netAmount;
                                                        cuoc.total_fee = feeAmount;
                                                        TOTAL_FEE += cuoc.total_fee;
                                                 } else {
                                                        TOTAL_LOSE += betAmount;
                                                 }
                                          }
                                   };

                                   // === XỬ LÝ TẤT CẢ CỬA ĐẶT CƯỢC, XÁC ĐỊNH THẮNG/THUA ===
                                   Object.values(SICBO_ENUM.DOOR_ENUM).forEach(doorName => {
                                          const betAmount = cuoc[doorName];

                                          if (betAmount > 0) {
                                                 let isWin = false;
                                                 // Tài/Xỉu
                                                 if (doorName === SICBO_ENUM.DOOR_ENUM.BIG) {
                                                        isWin = isBig; // Bỏ !isTriple, cho phép ăn Tài kể cả khi ra bộ ba
                                                 } else if (doorName === SICBO_ENUM.DOOR_ENUM.SMALL) {
                                                        isWin = isSmall; // Bỏ !isTriple, cho phép ăn Xỉu kể cả khi ra bộ ba
                                                 }
                                                 // Tổng điểm
                                                 else if (doorName.startsWith('sum_')) {
                                                        const sum = parseInt(doorName.replace('sum_', ''));
                                                        isWin = (total === sum);
                                                 }
                                                 // Bộ ba bất kỳ
                                                 else if (doorName === SICBO_ENUM.DOOR_ENUM.TRIPLE_ANY) {
                                                        isWin = isTriple;
                                                 }
                                                 // Bộ ba cụ thể
                                                 else if (doorName.startsWith('triple_')) {
                                                        const tripleNum = parseInt(doorName.replace('triple_', ''));
                                                        isWin = isTriple && tripleNumber === tripleNum;
                                                 }
                                                 // Bộ đôi
                                                 else if (doorName.startsWith('double_')) {
                                                        const doubleNum = parseInt(doorName.replace('double_', ''));
                                                        isWin = doubleNumbers.includes(doubleNum);
                                                        console.log("doubleNum", doubleNum, isWin);
                                                        console.log("doubleNumbers", doubleNumbers);
                                                 }
                                                 // Số đơn
                                                 else if (doorName.startsWith('single_')) {
                                                        const singleNum = parseInt(doorName.replace('single_', ''));
                                                        isWin = singleNumbers.includes(singleNum);
                                                 }
                                                 // Cặp số
                                                 else if (doorName.startsWith('pair_')) {
                                                        const [_, n1, n2] = doorName.split('_');
                                                        const pair = [parseInt(n1), parseInt(n2)];
                                                        isWin = singleNumbers.includes(pair[0]) && singleNumbers.includes(pair[1]);
                                                 }
                                                 // Gọi processBet với đúng isWin
                                                 processBet(doorName, betAmount, isWin);
                                          }
                                   });
                                   // === KẾT THÚC XỬ LÝ CỬA ===

                                   // nhà cái
                                   total_bet += TOTAL_BET;
                                   total_win += TOTAL_WIN;
                                   total_lose += TOTAL_LOSE;

                                   // nhà thầu vị
                                   total_contractor_bet += TOTAL_CONTRACTOR_BET;
                                   total_contractor_win += TOTAL_CONTRACTOR_WIN;
                                   total_contractor_lose += TOTAL_CONTRACTOR_LOSE;
                                   total_contractor_profit += TOTAL_CONTRACTOR_PROFIT;

                                   cuoc.paid = GameSicboBetOrderModel.PAID_ENUM.TRUE;
                                   cuoc.total_win = TOTAL_WIN + TOTAL_PLAYER_WIN;
                                   cuoc.total_lose = TOTAL_LOSE + TOTAL_PLAYER_LOSE;
                                   cuoc.is_win = TOTAL_WIN > 0 || TOTAL_CONTRACTOR_LOSE > 0 ? true : false;

                                   cuoc.save();

                                   const betOrderPayment = {
                                          is_bot: cuoc.is_bot,
                                          uid: cuoc.uid,
                                          username: cuoc.username,
                                          total_win: cuoc.total_win,
                                          total_lose: cuoc.total_lose,
                                   };
                                   return betOrderPayment;
                            }.bind(this),
                     ),
              ).then(
                     async function (arrayOfResults) {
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

              paymentPaid["total_contractor_bet"] = total_contractor_bet;
              paymentPaid["total_contractor_win"] = total_contractor_win;
              paymentPaid["total_contractor_lose"] = total_contractor_lose;

              Session.total_bet = total_bet;
              Session.total_win = total_win;
              Session.total_lose = total_lose;
              Session.total_refurn = total_refurn;

              Session.total_contractor_bet = total_contractor_bet;
              Session.total_contractor_win = total_contractor_win;
              Session.total_contractor_lose = total_contractor_lose;

              Session.completed = GameSicboSessionModel.COMPLETED_ENUM.TRUE;

              let updateTask = [];

              updateTask.push(Session.save());

              // nếu có người chơi làm thầu vị
              if (ROOM.contractor.info !== null) {
                     updateTask.push(
                            (async () => {
                                   // đối với phòng public
                                   if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) {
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
                                                        AppUserBalanceFluctModel.GAME_NAME.SICBO,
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
                                                        AppUserBalanceFluctModel.GAME_NAME.SICBO,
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
                                                 amount: Math.abs(total_contractor_profit),
                                                 before_balance: ROOM.contractor.start_balance,
                                                 after_balance: ROOM.contractor.info.balance,
                                                 info: ROOM.contractor.info,
                                          };
                                   }

                                   // đối với phòng private
                                   if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                                          const PrivateRoomContractor = await GameSicboPrivateRoomUserModel.findOne({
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

                                                 GameSicboBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        PrivateRoomContractor.id,
                                                        PrivateRoomContractor.username,
                                                        GameSicboBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                                        GameSicboBalanceFluctModel.TRANSACTION_TYPE_ENUM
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

                                                 GameSicboBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        PrivateRoomContractor.id,
                                                        PrivateRoomContractor.username,
                                                        GameSicboBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        GameSicboBalanceFluctModel.TRANSACTION_TYPE_ENUM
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
              const betOrderResults = await GameSicboBetOrderModel.findAll({
                     where: {
                            room_code: Session.room_code,
                            session: Session.session,
                            paid: GameSicboBetOrderModel.PAID_ENUM.TRUE,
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
                                                 total_win_real: 0,
                                                 total_lose: 0,
                                                 total_refurn: 0,
                                          };
                                   }
                                   winloseList[betOrder.uid].total_bet += betOrder.total_bet;
                                   winloseList[betOrder.uid].total_win += betOrder.total_win;
                                   winloseList[betOrder.uid].total_win_real += betOrder.total_win_real;
                                   winloseList[betOrder.uid].total_lose += betOrder.total_lose;
                                   winloseList[betOrder.uid].total_refurn += betOrder.total_refurn;
                            }),
                     );

                     // console.log(winloseList);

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
