const { Op } = require("sequelize");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");
const { CmsUserModel } = require("@Models/cms/user/user.model");
const { AppEventFirstDepositModel } = require("@Models/app/event/first_deposit/event_first_deposit.model");
const { AppEventMilestoneDepositModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit.model");
const { AppEventMilestoneDepositProgressModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit_progress.model");

const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");

const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");

const { expressLoggerError } = require("@Utils/logger");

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
       Overview: async (from, to) => {
              try {
                     const timeStart = from ? OS_TIME(from, "DD-MM-YYYY").startOf("day") : OS_TIME().startOf("day");
                     const timeEnd = to ? OS_TIME(to, "DD-MM-YYYY").endOf("day") : OS_TIME().endOf("day");

                     const SUMMARY = {
                            DEPOSIT: {
                                   SUCCESS: 0,
                                   FAILED: 0,
                                   PENDING: 0,
                                   PROCESSING: 0,
                                   AMOUNT: 0,
                                   FIRST_DEPOSIT: 0,
                                   REPEAT_DEPOSIT: 0,
                                   FEE: 0,
                            },
                            WITHDRAW: {
                                   SUCCESS: 0,
                                   FAILED: 0,
                                   PENDING: 0,
                                   PROCESSING: 0,
                                   AMOUNT: 0,
                                   FIRST_WITHDRAW: 0,
                                   REPEAT_WITHDRAW: 0,
                                   FEE: 0,
                            },
                            NEW_USER_REG: 0,
                            TOTAL_PLAYER_BALANCE: 0,
                            PLAYERS: {
                                   TOTAL: 0,
                                   ONLINE: 0,
                                   BOT: 0,
                                   DEALER: 0,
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
                                   SICBO: {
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
                                   VALID_BET_AMOUNT: 0,
                                   PROFIT: 0,
                            },
                            REFUND_BET: {
                                   USER: {
                                          VALID_BET: 0,
                                          WIN_LOSE: 0
                                   },
                                   AGENT: {
                                          VALID_BET: 0,
                                          WIN_LOSE: 0,
                                   },
                            },
                            EVENT: {
                                   FIRST_DEPOSIT: 0,
                                   MILESTONE_DEPOSIT: 0
                            },
                     };

                     // lấy giao dịch
                     async function getPaymentTransaction() {
                            const paymentRecord = await AppPaymentTransactionModel.findAll({
                                   where: {
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                                   attributes: [
                                          "uid",
                                          "username",
                                          "actAmount",
                                          "feeAmount",
                                          "transaction_type",
                                          "createdAt",
                                          "is_first",
                                          "status",
                                   ],
                            });
                            
                            // Tạo Set để đếm unique users
                            const firstDepositUsers = new Set();
                            const repeatDepositUsers = new Set();
                            const firstWithdrawUsers = new Set();
                            const repeatWithdrawUsers = new Set();
                            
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
                                                        firstDepositUsers.add(data.uid);
                                                        expressLoggerError.info(`FIRST_DEPOSIT: ${data.is_first}, user: ${data.username}, uid: ${data.uid}`);
                                                 } else {
                                                        repeatDepositUsers.add(data.uid);
                                                        expressLoggerError.info(`REPEAT_DEPOSIT: ${data.is_first}, user: ${data.username}, uid: ${data.uid}`);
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
                                                        firstWithdrawUsers.add(data.uid);
                                                 } else {
                                                        SUMMARY.WITHDRAW.REPEAT_WITHDRAW++;
                                                        repeatWithdrawUsers.add(data.uid);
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
                            
                            // Set số lượng unique users
                            SUMMARY.DEPOSIT.FIRST_DEPOSIT = firstDepositUsers.size;
                            SUMMARY.DEPOSIT.REPEAT_DEPOSIT = repeatDepositUsers.size;
                            SUMMARY.WITHDRAW.FIRST_WITHDRAW = firstWithdrawUsers.size;
                            SUMMARY.WITHDRAW.REPEAT_WITHDRAW = repeatWithdrawUsers.size;
                            
                            expressLoggerError.info(`FIRST_DEPOSIT users: ${firstDepositUsers.size}, REPEAT_DEPOSIT users: ${repeatDepositUsers.size}`);
                            expressLoggerError.info(`FIRST_WITHDRAW users: ${firstWithdrawUsers.size}, REPEAT_WITHDRAW users: ${repeatWithdrawUsers.size}`);
                            
                            return true;
                     }

                     // lấy số lượng user mới
                     async function getUserRegister() {
                            const userCount = await AppUserModel.count({
                                   where: {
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
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                   },
                            });
                            SUMMARY.TOTAL_PLAYER_BALANCE = systemPlayerBalance;
                            return true;
                     }

                     // lấy số lương người chơi của hệ thống - không bot
                     async function getSystemPlayerCount() {
                            const playerCount = await AppUserModel.count({
                                   where: { is_bot: AppUserModel.IS_BOT.FALSE },
                            });
                            SUMMARY.PLAYERS.TOTAL = playerCount;
                            return true;
                     }

                     // lấy số lượng người chơi của hệ thống - bot
                     async function getSystemBotCount() {
                            const botCount = await AppUserModel.count({
                                   where: { is_bot: AppUserModel.IS_BOT.TRUE },
                            });
                            SUMMARY.PLAYERS.BOT = botCount;
                            return true;
                     }

                     // lấy số lượng người chơi đang online
                     async function getSystemOnlinePlayerCount() {
                            const onlinePlayerCount = await AppUserModel.count({
                                   where: {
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
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                          verify: AppUserModel.VERIFY_ENUM.TRUE,
                                   },
                            });
                            SUMMARY.PLAYERS.VERIFIED = verifiedPlayerCount;
                            return true;
                     }

                     // lấy tổng số lượng người chơi đăng ký qua đại lý
                     async function getPlayerRegByAgent() {
                            const agentPlayerCount = await AppUserModel.count({
                                   where: {
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                          referral_uid: { [Op.ne]: null },
                                   },
                            });
                            SUMMARY.PLAYERS.REG_BY_AGENT = agentPlayerCount;
                            return true;
                     }

                     // lấy số lượng delear
                     async function getDealerCount() {
                            const dealerCount = await AppUserModel.count({
                                   where: {
                                          is_bot: AppUserModel.IS_BOT.FALSE,
                                          account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                                   },
                            });
                            SUMMARY.PLAYERS.DEALER = dealerCount;
                            return true;
                     }

                     // lấy tổng số đại lý
                     async function getTotalAgent() {
                            const agentCount = await AgentUserModel.count();
                            SUMMARY.AGENT = agentCount;
                            return true;
                     }

                     // lấy tổng số quản trị viên
                     async function getTotalAdmin() {
                            const adminCount = await CmsUserModel.count();
                            SUMMARY.ADMIN = adminCount;
                            return true;
                     }

                     /// GAME XOCDIA

                     async function getXocdiaProfit() {
                            const xocdiaBetOrderSumFee = await GameXocdiaBetOrderModel.sum("total_fee", {
                                   where: {
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                            });
                            SUMMARY.GAME.XOCDIA.FEE.PLAYER = xocdiaBetOrderSumFee;

                            const xocdiaContractorBetOrderSumFee = await GameXocdiaContractorBetOrderModel.sum(
                                   "total_fee",
                                   {
                                          where: {
                                                 createdAt: {
                                                        [Op.between]: [timeStart.format(), timeEnd.format()],
                                                 },
                                          },
                                   },
                            );
                            SUMMARY.GAME.XOCDIA.FEE.CONTRACTOR = xocdiaContractorBetOrderSumFee;
                            SUMMARY.GAME.XOCDIA.FEE.TOTAL = xocdiaBetOrderSumFee + xocdiaContractorBetOrderSumFee;
                            return true;
                     }

                     /// GAME SICBO

                     async function getSicboProfit() {
                            const sicboBetOrderSumFee = await GameSicboBetOrderModel.sum("total_fee", {
                                   where: {
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                            });
                            SUMMARY.GAME.SICBO.FEE.PLAYER = sicboBetOrderSumFee;

                            const sicboContractorBetOrderSumFee = await GameSicboContractorBetOrderModel.sum(
                                   "total_fee",
                                   {
                                          where: {
                                                 createdAt: {
                                                        [Op.between]: [timeStart.format(), timeEnd.format()],
                                                 },
                                          },
                                   },
                            );
                            SUMMARY.GAME.SICBO.FEE.CONTRACTOR = sicboContractorBetOrderSumFee;
                            SUMMARY.GAME.SICBO.FEE.TOTAL = sicboBetOrderSumFee + sicboContractorBetOrderSumFee;
                            return true;
                     }


                     async function getGameApiProfit() {
                            const gameApiBetOrder = await GameApiBetOrderModel.findAll({
                                   where: {
                                          createdAt: {
                                                 [Op.between]: [timeStart.format(), timeEnd.format()],
                                          },
                                   },
                                   attributes: ["amount", "bet_amount", "valid_bet_amount", "prize_amount"],
                            });
                            gameApiBetOrder.forEach((data) => {
                                   SUMMARY.GAME_API.AMOUNT += Number(data.amount);
                                   SUMMARY.GAME_API.BET_AMOUNT += Number(data.bet_amount);
                                   SUMMARY.GAME_API.VALID_BET_AMOUNT += Number(data.valid_bet_amount);
                                   SUMMARY.GAME_API.PROFIT += Number(data.prize_amount) - Number(data.valid_bet_amount);
                            });
                            return true;
                     }

                     async function getRefundBet() {

                            const refundBetUser = await AppUserRefundBetModel.findAll({
                                   where: {
                                          createdAt: { [Op.between]: [timeStart.format(), timeEnd.format()] },
                                          status: AppUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                                   },
                                   attributes: ["refund_amount", "refund_type"],
                            });

                            refundBetUser.forEach((data) => {
                                   if (data.refund_type === AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET) {
                                          SUMMARY.REFUND_BET.USER.VALID_BET += Number(data.refund_amount);
                                   } else if (data.refund_type === AppUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE) {
                                          SUMMARY.REFUND_BET.USER.WIN_LOSE += Number(data.refund_amount);
                                   }
                            });

                            const refundBetAgent = await AgentUserRefundBetModel.findAll({
                                   where: {
                                          createdAt: { [Op.between]: [timeStart.format(), timeEnd.format()] },
                                          status: AgentUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                                   },
                                   attributes: ["refund_amount", "refund_type"],
                            });

                            refundBetAgent.forEach((data) => {
                                   if (data.refund_type === AgentUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET) {
                                          SUMMARY.REFUND_BET.AGENT.VALID_BET += Number(data.refund_amount);
                                   } else if (data.refund_type === AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE) {
                                          SUMMARY.REFUND_BET.AGENT.WIN_LOSE += Number(data.refund_amount);
                                   }
                            });

                            return true;
                     }

                     async function getEvent() {
                            const firstDeposit = await AppEventFirstDepositModel.sum("rewardAmount", {
                                   where: {
                                          createdAt: { [Op.between]: [timeStart.format(), timeEnd.format()] },
                                          isReceiveReward: true,
                                   },
                            });
                            SUMMARY.EVENT.FIRST_DEPOSIT = firstDeposit || 0;

                            const milestoneDeposit = await AppEventMilestoneDepositProgressModel.sum("rewardAmount", {
                                   where: {
                                          createdAt: { [Op.between]: [timeStart.format(), timeEnd.format()] },
                                          isReceived: true,
                                   },
                            });
                            SUMMARY.EVENT.MILESTONE_DEPOSIT = milestoneDeposit || 0;
                     }

                     await Promise.all([
                            getPaymentTransaction(),
                            getUserRegister(),
                            getSystemPlayerBalance(),
                            getSystemPlayerCount(),
                            getSystemBotCount(),
                            getSystemOnlinePlayerCount(),
                            getVerifiedPlayerCount(),
                            getPlayerRegByAgent(),
                            getDealerCount(),
                            getTotalAgent(),
                            getTotalAdmin(),
                            getXocdiaProfit(),
                            getSicboProfit(),
                            getGameApiProfit(),
                            getRefundBet(),
                            getEvent(),
                     ]);
                     console.log('FINAL SUMMARY:', JSON.stringify(SUMMARY, null, 2));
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
