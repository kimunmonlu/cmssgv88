const workerpool = require('workerpool');
const { Op } = require("sequelize");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");

const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");

const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");

const createDatesObject = (startDate, endDate) => {
       const start = OS_TIME(startDate);
       const end = OS_TIME(endDate);
       const result = {};
       while (start <= end) {
              const formattedDate = start.format("DD-MM-YYYY");
              result[formattedDate] = 0;
              start.add(1, "days");
       }
       return result;
};

module.exports = {
       Overview: async (req, from, to, game_type) => {
              try {
                     const timeStart = from ? OS_TIME(from, "DD-MM-YYYY").startOf("day") : OS_TIME().startOf("day");
                     const timeEnd = to ? OS_TIME(to, "DD-MM-YYYY").endOf("day") : OS_TIME().endOf("day");

                     const agentListUsers = await AppUserModel.findAll({
                            where: {
                                   referral_uid: req.user.id,
                            },
                            attributes: ["id", "username", "balance", "createdAt"],
                     });
                     const agentListUsersIds = agentListUsers.map((item) => item.id);

                     const SUMMARY = {
                            DEPOSIT: {
                                   SUCCESS: 0,
                                   FAILED: 0,
                                   PENDING: 0,
                                   PROCESSING: 0,
                                   AMOUNT: 0,
                                   FIRST_DEPOSIT: 0,
                                   RE_DEPOSIT: 0,
                                   FEE: 0,
                            },
                            WITHDRAW: {
                                   SUCCESS: 0,
                                   FAILED: 0,
                                   PENDING: 0,
                                   PROCESSING: 0,
                                   AMOUNT: 0,
                                   FIRST_WITHDRAW: 0,
                                   RE_WITHDRAW: 0,
                                   FEE: 0,
                            },
                            NEW_USER_REG: 0,
                            TOTAL_PLAYER_BALANCE: 0,
                            PLAYERS: {
                                   TOTAL: 0,
                                   ONLINE: 0,
                                   VERIFIED: 0,
                            },
                            AGENT: 0,
                            ADMIN: 0,
                            GAME: {
                                   XOCDIA: {
                                          FEE: {
                                                 PLAYER: 0,
                                                 CONTRACTOR: 0,
                                                 TOTAL: 0,
                                          },
                                   },
                            },
                            GAME_API: {
                                   AMOUNT: 0,
                                   BET_AMOUNT: 0,
                                   PRIZE_AMOUNT: 0,
                                   TIP_AMOUNT: 0,
                                   VALID_BET_AMOUNT: 0,
                                   PROFIT: 0,
                            },
                            USERS_PROFIT_WINLOSE: {
                                   TOTAL_WIN: 0,
                                   TOTAL_LOSE: 0,
                                   TOTAL_BET: 0,
                                   TOTAL_FEE: 0,
                            },
                            AGENT_PROFIT: {
                                   GAME_SYSTEM: 0,
                                   GAME_API: 0,
                                   GAME_LOTTERY: 0,
                                   GAME_SPORT: 0,
                            },
                            AGENT_WINLOSE: 0,
                            REFUND_BET: {
                                   VALID_BET: 0,
                                   WIN_LOSE: 0,
                            },
                     };

                     // lấy giao dịch
                     async function getPaymentTransaction() {
                            const paymentRecord = await AppPaymentTransactionModel.findAll({
                                   where: {
                                          uid: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                                   attributes: [
                                          "actAmount",
                                          "feeAmount",
                                          "transaction_type",
                                          "createdAt",
                                          "is_first",
                                          "status",
                                   ],
                            });
                            paymentRecord.forEach((data) => {
                                   if (
                                          data.transaction_type ===
                                          AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT
                                   ) {
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS
                                          ) {
                                                 SUMMARY.DEPOSIT.SUCCESS++;
                                                 SUMMARY.DEPOSIT.AMOUNT += Number(data.actAmount);
                                                 SUMMARY.DEPOSIT.FEE += Number(data.feeAmount);
                                                 if (data.is_first) {
                                                        SUMMARY.DEPOSIT.FIRST_DEPOSIT++;
                                                 } else {
                                                        SUMMARY.DEPOSIT.RE_DEPOSIT++;
                                                 }
                                          }
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.ERROR
                                          ) {
                                                 SUMMARY.DEPOSIT.FAILED++;
                                          }
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PENDING
                                          ) {
                                                 SUMMARY.DEPOSIT.PENDING++;
                                          }
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING
                                          ) {
                                                 SUMMARY.DEPOSIT.PROCESSING++;
                                          }
                                   }

                                   if (
                                          data.transaction_type ===
                                          AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.WITHDRAW
                                   ) {
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS
                                          ) {
                                                 SUMMARY.WITHDRAW.SUCCESS++;
                                                 SUMMARY.WITHDRAW.AMOUNT += Number(data.actAmount);
                                                 SUMMARY.WITHDRAW.FEE += Number(data.feeAmount);
                                                 if (data.is_first) {
                                                        SUMMARY.WITHDRAW.FIRST_WITHDRAW++;
                                                 } else {
                                                        SUMMARY.WITHDRAW.RE_WITHDRAW++;
                                                 }
                                          }
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.ERROR
                                          ) {
                                                 SUMMARY.WITHDRAW.FAILED++;
                                          }
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PENDING
                                          ) {
                                                 SUMMARY.WITHDRAW.PENDING++;
                                          }
                                          if (
                                                 data.status ===
                                                 AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING
                                          ) {
                                                 SUMMARY.WITHDRAW.PROCESSING++;
                                          }
                                   }
                            });
                            return true;
                     }

                     // lấy số lượng user mới
                     async function getUserRegister() {
                            const userCount = await AppUserModel.count({
                                   where: {
                                          id: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                            });
                            SUMMARY.NEW_USER_REG = userCount;
                            return true;
                     }

                     // lấy tổng số lượng user
                     async function getSystemPlayerBalance() {
                            const systemPlayerBalance = await AppUserModel.sum("balance", {
                                   where: {
                                          id: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                   },
                            });
                            SUMMARY.TOTAL_PLAYER_BALANCE = systemPlayerBalance;
                            return true;
                     }

                     // lấy số lương người chơi của hệ thống - không bot
                     async function getSystemPlayerCount() {
                            const playerCount = await AppUserModel.count({
                                   where: {
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                          id: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                   },
                            });
                            SUMMARY.PLAYERS.TOTAL = playerCount;
                            return true;
                     }

                     // lấy số lượng người chơi đang online
                     async function getSystemOnlinePlayerCount() {
                            const onlinePlayerCount = await AppUserModel.count({
                                   where: {
                                          id: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                          is_online: AppUserModel.IS_ONLINE.TRUE,
                                   },
                            });
                            SUMMARY.PLAYERS.ONLINE = onlinePlayerCount;
                            return true;
                     }

                     // lấy tổng số lượng người chơi đã được xác thực
                     async function getVerifiedPlayerCount() {
                            const verifiedPlayerCount = await AppUserModel.count({
                                   where: {
                                          id: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                          verify: AppUserModel.VERIFY_ENUM.TRUE,
                                   },
                            });
                            SUMMARY.PLAYERS.VERIFIED = verifiedPlayerCount;
                            return true;
                     }

                     /// GAME XOCDIA

                     async function getXocdiaProfit() {
                            const xocdiaBetOrderSumFee = await GameXocdiaBetOrderModel.sum("total_fee", {
                                   where: {
                                          uid: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                            });
                            SUMMARY.GAME.XOCDIA.FEE.PLAYER = xocdiaBetOrderSumFee || 0;

                            const xocdiaContractorBetOrderSumFee = await GameXocdiaContractorBetOrderModel.sum(
                                   "total_fee",
                                   {
                                          where: {
                                                 contractor_uid: {
                                                        [Op.in]: agentListUsersIds,
                                                 },
                                                 createdAt: {
                                                        [Op.between]: [timeStart.format(), timeEnd.format()],
                                                 },
                                          },
                                   },
                            );
                            SUMMARY.GAME.XOCDIA.FEE.CONTRACTOR = xocdiaContractorBetOrderSumFee || 0;
                            SUMMARY.GAME.XOCDIA.FEE.TOTAL = xocdiaBetOrderSumFee + xocdiaContractorBetOrderSumFee || 0;
                            return true;
                     }

                     async function getGameApiProfit() {
                            const gameApiBetOrder = await GameApiBetOrderModel.findAll({
                                   where: {
                                          uid: {
                                                 [Op.in]: agentListUsersIds,
                                          },
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                                   attributes: ["amount", "bet_amount", "valid_bet_amount", "prize_amount", "tip_amount"],
                            });
                            gameApiBetOrder.forEach((data) => {
                                   SUMMARY.GAME_API.AMOUNT += Number(data.amount);
                                   SUMMARY.GAME_API.BET_AMOUNT += Number(data.bet_amount);
                                   SUMMARY.GAME_API.VALID_BET_AMOUNT += Number(data.valid_bet_amount);
                                   SUMMARY.GAME_API.PRIZE_AMOUNT += Number(data.prize_amount);
                                   SUMMARY.GAME_API.TIP_AMOUNT += Number(data.tip_amount);
                                   SUMMARY.GAME_API.PROFIT += Number(data.prize_amount) - Number(data.valid_bet_amount);
                            });
                            return true;
                     }

                     async function getUserProfitWinLose() {

                            const workerCaclWinloseGame = workerpool.pool('./src/app/workers/app/user/cacl_total_winlose_game.js', {
                                   maxWorkers: 1, // chỉ cần 1 worker
                                   workerType: 'thread'
                            });

                            // const workerCaclProfitAgentByUser = workerpool.pool('./src/app/workers/agent/cacl_total_profit_agent.js', {
                            //        maxWorkers: 1, // chỉ cần 1 worker
                            //        workerType: 'thread'
                            // });

                            const userIds = agentListUsersIds;
                            const resultsWinloseGame = await workerCaclWinloseGame.exec('calculateMultiByListUserId', [userIds, timeStart.format(), timeEnd.format(), game_type]);

                            SUMMARY.USERS_PROFIT_WINLOSE.TOTAL_WIN = resultsWinloseGame.total_win || 0;
                            SUMMARY.USERS_PROFIT_WINLOSE.TOTAL_LOSE = resultsWinloseGame.total_lose || 0;
                            SUMMARY.USERS_PROFIT_WINLOSE.TOTAL_BET = resultsWinloseGame.total_bet || 0;
                            SUMMARY.USERS_PROFIT_WINLOSE.TOTAL_FEE = resultsWinloseGame.total_fee || 0;

                            return true;
                     }

                     async function getAgentProfit() {
                            const workerCaclProfitAgent = workerpool.pool('./src/app/workers/agent/cacl_total_profit_agent.js', {
                                   maxWorkers: 1, // chỉ cần 1 worker
                                   workerType: 'thread'
                            });

                            const userIds = [req.user.id]; // chỉ lấy profit của đại lý hiện tại
                            const resultsProfitAgent = await workerCaclProfitAgent.exec('calculateProfitAgent', [userIds, timeStart.format(), timeEnd.format(), game_type]);

                            if (resultsProfitAgent.length > 0) {
                                   SUMMARY.AGENT_PROFIT.GAME_SYSTEM = resultsProfitAgent[0].game_system || 0;
                                   SUMMARY.AGENT_PROFIT.GAME_API = resultsProfitAgent[0].game_api || 0;
                                   SUMMARY.AGENT_PROFIT.GAME_LOTTERY = resultsProfitAgent[0].game_lottery || 0;
                                   SUMMARY.AGENT_PROFIT.GAME_SPORT = resultsProfitAgent[0].game_sport || 0;
                            }

                            SUMMARY.AGENT_WINLOSE = (SUMMARY.AGENT_PROFIT.GAME_API + SUMMARY.AGENT_PROFIT.GAME_LOTTERY + SUMMARY.AGENT_PROFIT.GAME_SPORT) - SUMMARY.AGENT_PROFIT.GAME_SYSTEM;

                            return true;
                     }

                     async function getRefundBet() {

                            const refundBetAgent = await AgentUserRefundBetModel.findAll({
                                   where: {
                                          uid: req.user.id,
                                          createdAt: { [Op.between]: [timeStart.format(), timeEnd.format()] },
                                          status: AgentUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                                   },
                                   attributes: ["refund_amount", "refund_type"],
                            });

                            refundBetAgent.forEach((data) => {
                                   if (data.refund_type === AgentUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET) {
                                          SUMMARY.REFUND_BET.VALID_BET += Number(data.refund_amount);
                                   } else if (data.refund_type === AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE) {
                                          SUMMARY.REFUND_BET.WIN_LOSE += Number(data.refund_amount);
                                   }
                            });

                            return true;
                     }

                     await Promise.all([
                            getPaymentTransaction(),
                            getUserRegister(),
                            getSystemPlayerBalance(),
                            getSystemPlayerCount(),
                            getSystemOnlinePlayerCount(),
                            getVerifiedPlayerCount(),
                            getXocdiaProfit(),
                            getGameApiProfit(),
                            getUserProfitWinLose(),
                            getAgentProfit(),
                            getRefundBet(),
                     ]);
                     return SUMMARY;
              } catch (e) {
                     console.log(e);
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                     );
              }
       },
};
