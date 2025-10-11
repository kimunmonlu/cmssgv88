const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { GameApiProductListModel } = require("@Models/game_api/config/product_config.model");

module.exports = {
       ListHistory: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const [total, data, sum] = await Promise.all([
                     GameApiBetOrderModel.count({ where: match, distinct }), // Count query
                     GameApiBetOrderModel.scope(assocScopes).findAll({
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
                     GameApiBetOrderModel.findAll({
                            where: match,
                            attributes: ["amount", "bet_amount", "valid_bet_amount", "prize_amount", "tip_amount"],
                     }),
              ]);

              const data_success = await Promise.all(
                     data.map(async (bet_order) => {
                            const product = await GameApiProductListModel.findOne({
                                   where: {
                                          product_type: bet_order.product_type,
                                   },
                                   attributes: ["product_type", "product_name", "product_code"],
                            });
                            return {
                                   ...bet_order.toJSON(), // Chuyển item thành JSON object
                                   product_data: product,
                            };
                     }),
              );
              const sum_data = sum.reduce(
                     (acc, curr) => {
                            acc.prize_amount += curr.prize_amount;
                            acc.tip_amount += curr.tip_amount;
                            acc.amount += curr.amount;
                            acc.bet_amount += curr.bet_amount;
                            acc.valid_bet_amount += curr.valid_bet_amount;
                            return acc;
                     },
                     { amount: 0, bet_amount: 0, valid_bet_amount: 0, prize_amount: 0, tip_amount: 0 },
              );

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
                     sum: sum_data,
              });
       },
};
