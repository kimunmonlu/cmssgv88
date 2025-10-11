const workerpool = require('workerpool');
const { Op } = require("sequelize");
const { AgentUserModel } = require("@Models/agent/user/user.model");
const { AgentConfigModel } = require("@Models/agent/config/config.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");
const { randomString } = require("@Utils/string/random");

module.exports = {
       GetAgentInfo: async function (id) {
              let assocScopes = ["withConfig"];
              const info = await AgentUserModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["password", "role", "deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              return RESP_DATA.SUCCESS(info);
       },
       GetListAgentUsers: async function (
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
                     AgentUserModel.count({ where: match, distinct }), // Count query
                     AgentUserModel.scope(assocScopes).findAll({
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

              const [start, end] = UTIL.squelizeExtractDateRange(time_range.createdAt);

              const workerCaclWinloseGame = workerpool.pool('./src/app/workers/app/user/cacl_total_winlose_game.js', {
                     maxWorkers: 1, // chỉ cần 1 worker
                     workerType: 'thread'
              });

              const data_success = await Promise.all(data.map(async item => {
                     item = item.get({ plain: true });
                     const userRef = await AppUserModel.findAll({
                            where: { referral_uid: item.id },
                            attributes: ["id", "username", "nickname"],
                     });
                     const userIds = userRef ? userRef.map(user => user.id) : [];
                     const resultsWinloseGame = await workerCaclWinloseGame.exec('calculateMultiByListUserId', [userIds, start, end, game_type]);

                     const refundUsers = { valid_bet: 0, win_lose: 0 };

                     const refundBetUsers = await AppUserRefundBetModel.findAll({
                            where: {
                                   uid: { [Op.in]: userIds },
                                   status: AppUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                                   createdAt: time_range.createdAt,
                                   ...(game_type !== "all" ? { game_type: game_type } : {}),
                            },
                            attributes: ["refund_type", "refund_amount"],
                     });

                     refundBetUsers.forEach(item => { refundUsers[item.refund_type] += item.refund_amount; });


                     const refundAgents = { valid_bet: 0, win_lose: 0 };

                     const refundBetAgents = await AgentUserRefundBetModel.findAll({
                            where: {
                                   uid: item.id,
                                   status: AgentUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                                   createdAt: time_range.createdAt,
                                   ...(game_type !== "all" ? { game_type: game_type } : {}),
                            },
                            attributes: ["refund_type", "refund_amount"],
                     });

                     refundBetAgents.forEach(item => { refundAgents[item.refund_type] += item.refund_amount; });

                     return {
                            ...item,
                            users: userIds,
                            users_profit: resultsWinloseGame,
                            refund_bet_users: refundUsers,
                            refund_bet_agents: refundAgents,
                     };
              }));


              const workerCaclProfitAgent = workerpool.pool('./src/app/workers/agent/cacl_total_profit_agent.js', {
                     maxWorkers: 1, // chỉ cần 1 worker
                     workerType: 'thread'
              });

              const userIds = data_success.map(item => item.id);
              const resultsProfitAgent = await workerCaclProfitAgent.exec('calculateProfitAgent', [userIds, start, end, game_type]);

              // Thêm cột profit vào từng user trong data_success dựa vào kết quả trả về từ results
              const data_success_with_profit = data_success.map(user => {
                     const found = resultsProfitAgent.find(r => r.uid === user.id);
                     return {
                            ...user,
                            profit: found
                                   ? { game_system: found.game_system, game_api: found.game_api, game_lottery: found.game_lottery, game_sport: found.game_sport }
                                   : { game_system: 0, game_api: 0, game_lottery: 0, game_sport: 0 }
                     };
              });


              try {
                     // 🔴 ĐÓNG WORKER SAU KHI XỬ LÝ XONG
                     await workerCaclWinloseGame.terminate();

                     // 🔴 ĐÓNG WORKER SAU KHI XỬ LÝ XONG
                     await workerCaclProfitAgent.terminate();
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
       CreateAgentUser: async function (user) {
              // check exist account same username
              if (
                     await AgentUserModel.findOne({
                            where: { username: user.username },
                     })
              )
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                            TEXT_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                     );
              // check exist account same phone
              if (await AgentUserModel.findByPhoneNumber(user.phone))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                            TEXT_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                     );
              // check exist account same email
              if (await AgentUserModel.findByEmail(user.email))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                            TEXT_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                     );

              // đăng kí tài khoản
              user.account_type = AgentUserModel.ACCOUNT_TYPE_ENUM.AGENCY;
              user.name = user.name.toUpperCase();
              user.username = user.username.toLowerCase();
              user.referral_code = user.referral_code.toLowerCase();
              user.phone = user.phone || null;
              user.balance = 0;
              user.password = user.password;
              user.role = user.role;
              user.security_token = randomString(10);
              const userSaved = await AgentUserModel.create(user);
              await userSaved.reload();
              const userDocument = userSaved.toJSON();
              delete userDocument.password;
              delete userDocument.deletedAt;

              await AgentConfigModel.create({
                     uid: userSaved.id,
                     percent_game_system: 0,
                     percent_game_api: 0,
                     percent_game_lottery: 0,
                     percent_game_sport: 0,
              });

              return RESP_DATA.SUCCESS(userDocument);
       },
       UpdateAgentInfo: async function (data) {
              let assocScopes = [];
              const info = await AgentUserModel.scope(assocScopes).findOne({
                     where: { id: data.id },
                     attributes: { exclude: ["deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );

              if (data?.account_type && Object.values(AgentUserModel.ACCOUNT_TYPE_ENUM).indexOf(data.account_type) > -1)
                     info.account_type = data.account_type;
              if (data?.name) info.name = data.name;
              if (data?.username) {
                     if (info.username != data.username) {
                            const CheckDumplicate = await AgentUserModel.findByUsername(data.username);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                                   );
                            info.username = data.username;
                     }
              }
              if (data?.phone) {
                     if (info.phone != data.phone) {
                            const CheckDumplicate = await AgentUserModel.findByPhoneNumber(data.phone);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                                   );
                            info.phone = data.phone;
                     }
              }
              if (data?.email) {
                     if (info.email != data.email) {
                            const CheckDumplicate = await AgentUserModel.findByEmail(data.email);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                                   );
                            info.email = data.email;
                     }
              }
              if (data?.status && Object.values(AgentUserModel.STATUS_ENUM).indexOf(data.status) > -1)
                     info.status = data.status;
              if (
                     Object.keys(data).includes("verify") &&
                     Object.values(AgentUserModel.VERIFY_ENUM).indexOf(data.verify) > -1
              )
                     info.verify = data.verify;

              if (data?.balance) info.balance = data.balance;

              await info.save();
              info.reload();

              return RESP_DATA.SUCCESS(info);
       },
       UpdateAgentPassword: async function (data) {
              const info = await AgentUserModel.findOne({
                     where: { id: data.id },
                     attributes: { include: ["password"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              info.password = data.password;
              await info.save();
              info.reload();
              return RESP_DATA.SUCCESS(info);
       },
       UpdateAgentConfig: async function (data) {
              const info = await AgentConfigModel.findOne({ where: { uid: data.id } });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );

              info.percent_game_system = data.percent_game_system;
              info.percent_game_api = data.percent_game_api;
              info.percent_game_lottery = data.percent_game_lottery;
              info.percent_game_sport = data.percent_game_sport;
              await info.save();
              info.reload();
              return RESP_DATA.SUCCESS(info);
       },
};
