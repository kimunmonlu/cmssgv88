const workerpool = require('workerpool');
const { AgentUserModel } = require("@Models/agent/user/user.model");
const { AgentConfigModel } = require("@Models/agent/config/config.model");
const { AppUserModel } = require("@Models/app/user/user.model");

const PaymentTransactionService = require("@Services/payment/payment_transaction.service");


module.exports = {
       GetAllRefUserByAgent: async function (agent) {
              const refUsers = await AppUserModel.findAll({
                     where: { referral_uid: agent.id },
                     attributes: ["id", "username", "nickname"],
                     raw: true,
              });
              return refUsers;
       },
       GetListUsers: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              time_range = {},
              game_type = "all",
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppUserModel.count({ where: match, distinct }), // Count query
                     AppUserModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [
                                   ["is_online", sort],
                                   ["id", sort],
                            ],
                            attributes,
                            distinct,
                     }),
              ]);

              const data_success = await Promise.all(
                     data.map(async (item) => {
                            const plainItem = item.get({ plain: true }); // chuyển từ Sequelize instance thành object thường
                            const statis = await PaymentTransactionService.GetSatisPaymentUser(plainItem.id);
                            return {
                                   ...plainItem,
                                   ...statis,
                            };
                     }),
              );

              const [start, end] = UTIL.squelizeExtractDateRange(time_range.createdAt);

              const workerCaclWinloseGame = workerpool.pool('./src/app/workers/app/user/cacl_total_winlose_game.js', {
                     maxWorkers: 1, // chỉ cần 1 worker
                     workerType: 'thread'
              });

              const workerCaclProfitAgentByUser = workerpool.pool('./src/app/workers/agent/cacl_total_profit_agent.js', {
                     maxWorkers: 1, // chỉ cần 1 worker
                     workerType: 'thread'
              });

              const userIds = data_success.map(item => item.id);
              const results_profit_winlose_game = await workerCaclWinloseGame.exec('calculate', [userIds, start, end, game_type]);
              const results_profit_agent_by_user = await workerCaclProfitAgentByUser.exec('calculateProfitAgentByUser', [userIds, start, end, game_type]);

              // Thêm cột profit vào từng user trong data_success dựa vào kết quả trả về từ results
              const data_success_with_profit = data_success.map(user => {
                     const foundProfitWinLoseGame = results_profit_winlose_game.find(r => r.uid === user.id);
                     const foundAgentUserProfit = results_profit_agent_by_user.find(r => r.uid === user.id);

                     return {
                            ...user,
                            users_profit_winlose_game: foundProfitWinLoseGame
                                   ? { total_win: foundProfitWinLoseGame.total_win, total_lose: foundProfitWinLoseGame.total_lose, total_fee: foundProfitWinLoseGame.total_fee, total_bet: foundProfitWinLoseGame.total_bet }
                                   : { total_win: 0, total_lose: 0, total_fee: 0, total_bet: 0 },
                            agent_profit: foundAgentUserProfit
                                   ? { game_system: foundAgentUserProfit.game_system, game_api: foundAgentUserProfit.game_api, game_lottery: foundAgentUserProfit.game_lottery, game_sport: foundAgentUserProfit.game_sport }
                                   : { game_system: 0, game_api: 0, game_lottery: 0, game_sport: 0 },
                            agent_winlose: foundAgentUserProfit
                                   ? (foundAgentUserProfit.game_api + foundAgentUserProfit.game_lottery + foundAgentUserProfit.game_sport) - foundAgentUserProfit.game_system
                                   : 0,
                     };
              });

              try {
                     // 🔴 ĐÓNG WORKER SAU KHI XỬ LÝ XONG
                     await workerCaclWinloseGame.terminate();
                     await workerCaclProfitAgentByUser.terminate();
              } catch (e) {
                     console.log(e);
              }


              return RESP_DATA.SUCCESS({
                     result: data_success_with_profit,
                     page,
                     limit,
                     total,
              });
       },
}