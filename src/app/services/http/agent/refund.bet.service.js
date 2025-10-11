const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");

module.exports = {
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

              const [total, data] = await Promise.all([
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

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
                     // sum: sum_data,
                     // winlose_of_bet: winlose_of_bet
              });
       },
};
