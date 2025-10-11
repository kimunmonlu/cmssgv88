const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");

const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");

const { AppSettingModel } = require("@Models/setting/setting.model");

const configKeysUser = [
       "refund_bet_user_status",
       "refund_bet_user_at_hour",
       "refund_bet_user_by_period_time",
       "refund_bet_user_type",
       "refund_bet_user_percent_game_system",
       "refund_bet_user_percent_game_api",
       "refund_bet_user_percent_game_sport",
       "refund_bet_user_percent_game_lottery",
];

const configKeysAgent = [
       "refund_bet_agent_status",
       "refund_bet_agent_at_hour",
       "refund_bet_agent_by_period_time",
       "refund_bet_agent_type",
       "refund_bet_agent_percent_game_system",
       "refund_bet_agent_percent_game_api",
       "refund_bet_agent_percent_game_sport",
       "refund_bet_agent_percent_game_lottery",
];

module.exports = {
       ListRefundBetUser: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {

              // console.log(match);

              const [total, data, sum] = await Promise.all([
                     AppUserRefundBetModel.count({ where: match, distinct }), // Count query
                     AppUserRefundBetModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes: {
                                   ...attributes,
                                   exclude: attributes.exclude ? attributes.exclude : ["deletedAt"],
                            },
                            distinct,
                     }),
                     AppUserRefundBetModel.findAll({
                            where: match,
                            order: [["id", sort]],
                            attributes: ["game_type", "refund_amount", "refund_type"],
                     }),
              ]);

              const data_success = await Promise.all(
                     data.map(async (refund_bet) => {
                            /***
                             * Mix data refund bet with game data
                             */
                            let bet_order_data = {
                                   bet_id: refund_bet.bet_order_id,
                                   valid_bet_amount: 0,
                                   win_lose_amount: 0,
                            };

                            if (refund_bet.refund_by === AppUserRefundBetModel.REFUND_BY_ENUM.API) {
                                   const getBetOrder = await GameApiBetOrderModel.findOne({
                                          where: { id: refund_bet.bet_order_id },
                                          attributes: ["id", "valid_bet_amount", "prize_amount"],
                                   });
                                   bet_order_data.valid_bet_amount = getBetOrder.valid_bet_amount;
                                   bet_order_data.win_lose_amount = Math.abs(getBetOrder.prize_amount - getBetOrder.valid_bet_amount);
                            };

                            if (refund_bet.refund_by === AppUserRefundBetModel.REFUND_BY_ENUM.XOCDIA) {
                                   const getBetOrder = await GameXocdiaBetOrderModel.findOne({
                                          where: { id: refund_bet.bet_order_id },
                                          attributes: [
                                                 "id",
                                                 "bet_door",
                                                 "even",
                                                 "even_low",
                                                 "even_high",
                                                 "odd",
                                                 "odd_low",
                                                 "odd_high",
                                                 "red3",
                                                 "red4",
                                                 "white3",
                                                 "white4",
                                                 "total_win_real",
                                                 "total_lose",
                                                 "is_win"
                                          ],
                                   });
                                   bet_order_data.valid_bet_amount = getBetOrder[getBetOrder.bet_door];
                                   bet_order_data.win_lose_amount = (getBetOrder.is_win) ? getBetOrder.total_win_real : getBetOrder.total_lose;
                            };

                            if (refund_bet.refund_by === AppUserRefundBetModel.REFUND_BY_ENUM.XOCDIA_CONTRACTOR) {
                                   const getBetOrder = await GameXocdiaContractorBetOrderModel.findOne({
                                          where: {
                                                 id: refund_bet.bet_order_id, room_code: "public_1",
                                          },
                                          attributes: ["id", "total_bet", "total_win", "total_lose", "is_win"],
                                   });
                                   bet_order_data.valid_bet_amount = getBetOrder.total_bet;
                                   bet_order_data.win_lose_amount = (getBetOrder.is_win) ? getBetOrder.total_win : getBetOrder.total_lose;
                            };

                            return {
                                   ...refund_bet.toJSON(), // Chuyển item thành JSON object
                                   bet_order_data: bet_order_data,
                            };
                     }),
              );

              let sum_data = {
                     game_system: 0,
                     game_api: 0,
                     game_sport: 0,
                     game_lottery: 0,
              };

              sum.forEach((curr) => {
                     if (curr.game_type === AppUserRefundBetModel.GAME_TYPE_ENUM.SYSTEM) {
                            sum_data.game_system += curr.refund_amount;
                     } else if (curr.game_type === AppUserRefundBetModel.GAME_TYPE_ENUM.API) {
                            sum_data.game_api += curr.refund_amount;
                     } else if (curr.game_type === AppUserRefundBetModel.GAME_TYPE_ENUM.SPORT) {
                            sum_data.game_sport += curr.refund_amount;
                     } else if (curr.game_type === AppUserRefundBetModel.GAME_TYPE_ENUM.LOTTERY) {
                            sum_data.game_lottery += curr.refund_amount;
                     }
              });

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
                     sum: sum_data,
              });
       },
       ListRefundBetAgent: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {

              // console.log(match);

              const [total, data, sum] = await Promise.all([
                     AgentUserRefundBetModel.count({ where: match, distinct }), // Count query
                     AgentUserRefundBetModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes: {
                                   ...attributes,
                                   exclude: attributes.exclude ? attributes.exclude : ["deletedAt"],
                            },
                            distinct,
                     }),
                     AgentUserRefundBetModel.findAll({
                            where: match,
                            order: [["id", sort]],
                            attributes: ["game_type", "refund_amount", "refund_type"],
                     }),
              ]);

              const data_success = await Promise.all(
                     data.map(async (refund_bet) => {
                            /***
                             * Mix data refund bet with game data
                             */
                            let bet_order_data = {
                                   bet_id: refund_bet.bet_order_id,
                                   valid_bet_amount: 0,
                                   win_lose_amount: 0,
                            };

                            if (refund_bet.refund_by === AgentUserRefundBetModel.REFUND_BY_ENUM.API) {
                                   const getBetOrder = await GameApiBetOrderModel.findOne({
                                          where: { id: refund_bet.bet_order_id },
                                          attributes: ["id", "valid_bet_amount", "prize_amount"],
                                   });
                                   bet_order_data.valid_bet_amount = getBetOrder.valid_bet_amount;
                                   bet_order_data.win_lose_amount = Math.abs(getBetOrder.prize_amount - getBetOrder.valid_bet_amount);
                            };

                            if (refund_bet.refund_by === AgentUserRefundBetModel.REFUND_BY_ENUM.XOCDIA) {
                                   const getBetOrder = await GameXocdiaBetOrderModel.findOne({
                                          where: { id: refund_bet.bet_order_id },
                                          attributes: [
                                                 "id",
                                                 "bet_door",
                                                 "even",
                                                 "even_low",
                                                 "even_high",
                                                 "odd",
                                                 "odd_low",
                                                 "odd_high",
                                                 "red3",
                                                 "red4",
                                                 "white3",
                                                 "white4",
                                                 "total_win_real",
                                                 "total_lose",
                                                 "is_win"
                                          ],
                                   });
                                   bet_order_data.valid_bet_amount = getBetOrder[getBetOrder.bet_door];
                                   bet_order_data.win_lose_amount = (getBetOrder.is_win) ? getBetOrder.total_win_real : getBetOrder.total_lose;
                            };

                            if (refund_bet.refund_by === AgentUserRefundBetModel.REFUND_BY_ENUM.XOCDIA_CONTRACTOR) {
                                   const getBetOrder = await GameXocdiaContractorBetOrderModel.findOne({
                                          where: {
                                                 id: refund_bet.bet_order_id, room_code: "public_1",
                                          },
                                          attributes: ["id", "total_bet", "total_win", "total_lose", "is_win"],
                                   });
                                   bet_order_data.valid_bet_amount = getBetOrder.total_bet;
                                   bet_order_data.win_lose_amount = (getBetOrder.is_win) ? getBetOrder.total_win : getBetOrder.total_lose;
                            };

                            return {
                                   ...refund_bet.toJSON(), // Chuyển item thành JSON object
                                   bet_order_data: bet_order_data,
                            };
                     }),
              );

              let sum_data = {
                     game_system: 0,
                     game_api: 0,
                     game_sport: 0,
                     game_lottery: 0,
              };

              sum.forEach((curr) => {
                     if (curr.game_type === AgentUserRefundBetModel.GAME_TYPE_ENUM.SYSTEM) {
                            sum_data.game_system += curr.refund_amount;
                     } else if (curr.game_type === AgentUserRefundBetModel.GAME_TYPE_ENUM.API) {
                            sum_data.game_api += curr.refund_amount;
                     } else if (curr.game_type === AgentUserRefundBetModel.GAME_TYPE_ENUM.SPORT) {
                            sum_data.game_sport += curr.refund_amount;
                     } else if (curr.game_type === AgentUserRefundBetModel.GAME_TYPE_ENUM.LOTTERY) {
                            sum_data.game_lottery += curr.refund_amount;
                     }
              });

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
                     sum: sum_data,
              });
       },
       GetConfigRefundBetUser: async function () {
              const configKeys = configKeysUser;
              const data = await AppSettingModel.findAll({
                     where: { key: { [Op.in]: configKeys } },
                     attributes: ["id", "key", "value", "description"],
                     order: [["id", "ASC"]],
              });

              // Trả về mảng các object { id, key, value, description }
              return data.map(item => ({
                     id: item.id,
                     key: item.key,
                     value: item.value,
                     description: item.description
              }));
       },
       UpdateConfigRefundBetUser: async function (data) {
              // Nếu data là object với dạng { key: value }, chuyển thành mảng [{ key, value }]
              if (!Array.isArray(data) && typeof data === "object" && data !== null) {
                     data = Object.keys(data).map(key => ({
                            key: key,
                            value: data[key]
                     }));
              }
              // Kiểm tra nếu data không phải là mảng thì trả về lỗi
              if (!Array.isArray(data)) {
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            "Dữ liệu gửi lên không hợp lệ, phải là một mảng."
                     );
              }

              // data có dạng [{ key: ..., value: ... }, ...]
              // Tìm và cập nhật từng cấu hình theo key
              for (const item of data) {
                     // configKeysUser
                     if (!configKeysUser.includes(item.key)) continue;
                     const config = await AppSettingModel.findOne({ where: { key: item.key } });
                     if (config) {
                            await config.update({ value: item.value });
                     }
              }
              return RESP_DATA.SUCCESS(data);
       },
       GetConfigRefundBetAgent: async function () {
              const configKeys = configKeysAgent;

              const data = await AppSettingModel.findAll({
                     where: { key: { [Op.in]: configKeys } },
                     attributes: ["id", "key", "value", "description"],
                     order: [["id", "ASC"]],
              });

              return data.map(item => ({
                     id: item.id,
                     key: item.key,
                     value: item.value,
                     description: item.description
              }));
       },
       UpdateConfigRefundBetAgent: async function (data) {
              // data có dạng [{ key: ..., value: ... }, ...]

              // Nếu data là object với dạng { key: value }, chuyển thành mảng [{ key, value }]
              if (!Array.isArray(data) && typeof data === "object" && data !== null) {
                     data = Object.keys(data).map(key => ({
                            key: key,
                            value: data[key]
                     }));
              }

              // Kiểm tra nếu data không phải là mảng thì trả về lỗi
              if (!Array.isArray(data)) {
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            "Dữ liệu gửi lên không hợp lệ, phải là một mảng."
                     );
              }
              // Tìm và cập nhật từng cấu hình theo key
              for (const item of data) {
                     // configKeysAgent
                     if (!configKeysAgent.includes(item.key)) continue;
                     const config = await AppSettingModel.findOne({ where: { key: item.key } });
                     if (config) {
                            await config.update({ value: item.value });
                     }
              }
              return RESP_DATA.SUCCESS(data);
       },
};
