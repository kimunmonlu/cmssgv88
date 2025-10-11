const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { GameApiProductListModel } = require("@Models/game_api/config/product_config.model");
const { GameApiGameListModel } = require("@Models/game_api/config/game_config.model");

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

              // console.log(match);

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
                            attributes: ["id", "amount", "bet_amount", "valid_bet_amount", "prize_amount", "tip_amount", "action"],
                            order: [["createdAt", sort]],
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
                            const game = await GameApiGameListModel.findOne({
                                   where: {
                                          product_type: bet_order.product_type,
                                          game_type: bet_order.game_type,
                                          game_code: bet_order.game_code,
                                   },
                                   attributes: ["game_name", "game_code", "game_icon"],
                            });
                            return {
                                   ...bet_order.toJSON(), // Chuyển item thành JSON object
                                   product_data: product,
                                   game_data: game,
                            };
                     }),
              );

              let winlose_of_bet = 0;
              const sum_data = { amount: 0, bet_amount: 0, valid_bet_amount: 0, prize_amount: 0, tip_amount: 0, winlose: 0 };

              sum.forEach((curr) => {
                     sum_data.prize_amount += (curr.valid_bet_amount > 0 && curr.action != GameApiBetOrderModel.ACTION_ENUM.ROLLBACK) ? curr.prize_amount : 0;
                     sum_data.tip_amount += curr.tip_amount;
                     sum_data.amount += curr.amount;
                     sum_data.bet_amount += curr.bet_amount;
                     sum_data.valid_bet_amount += (curr.valid_bet_amount > 0 && curr.action != GameApiBetOrderModel.ACTION_ENUM.ROLLBACK) ? curr.valid_bet_amount : 0;
                     let winlose = (curr.valid_bet_amount > 0 && curr.action != GameApiBetOrderModel.ACTION_ENUM.ROLLBACK) ? curr.prize_amount - curr.valid_bet_amount : 0;
                     sum_data.winlose += winlose;
                     winlose_of_bet += Math.abs(winlose);
              });

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
                     sum: sum_data,
                     winlose_of_bet: winlose_of_bet
              });
       },
       GameList: async function (
              page = 1,
              limit = 10,
              sort = "ASC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const [total, data] = await Promise.all([
                     GameApiGameListModel.count({ where: match, distinct }), // Count query
                     GameApiGameListModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            // order: [["id", sort]],
                            attributes: {
                                   ...attributes,
                                   exclude: attributes.exclude ? attributes.exclude : ["deletedAt"],
                            },
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       Action: {
              GetDetail: async function (id) {
                     try {
                            const game = await GameApiGameListModel.findByPk(id);

                            if (!game) {
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.NOT_FOUND,
                                          "Game không tồn tại",
                                          TEXT_ENUM.ERROR_FORM.NOT_FOUND
                                   );
                            }

                            return RESP_DATA.SUCCESS({
                                   data: game
                            });
                     } catch (error) {
                            console.error("Error getting game detail:", error);
                            throw error;
                     }
              },
              Create: async function (data) {
                     try {
                            // Kiểm tra game đã tồn tại chưa
                            const existingGame = await GameApiGameListModel.findOne({
                                   where: {
                                          product_type: data.product_type,
                                          game_code: data.game_code
                                   }
                            });

                            if (existingGame) {
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.DUPLICATE,
                                          "Game đã tồn tại với product_type và game_code này",
                                          TEXT_ENUM.ERROR_FORM.DUPLICATE
                                   );
                            }

                            // Tạo game mới
                            const newGame = await GameApiGameListModel.create(data);

                            return RESP_DATA.SUCCESS({
                                   message: "Tạo game thành công",
                                   data: newGame
                            });
                     } catch (error) {
                            console.error("Error creating game:", error);
                            throw error;
                     }
              },
              Update: async function (data) {
                     try {

                            // Kiểm tra game có tồn tại không
                            const existingGame = await GameApiGameListModel.findByPk(data.id);
                            if (!existingGame) {
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.NOT_FOUND,
                                          "Game không tồn tại",
                                          TEXT_ENUM.ERROR_FORM.NOT_FOUND
                                   );
                            }

                            // Cập nhật game
                            await existingGame.update(data);

                            // Xóa cache nếu có
                            const cacheKey = `game_api:get_game:${existingGame.product_type}:${existingGame.game_code}`;
                            if (REDIS) {
                                   await REDIS.delete(cacheKey);
                            }

                            return RESP_DATA.SUCCESS({
                                   message: "Cập nhật game thành công",
                                   data: existingGame
                            });
                     } catch (error) {
                            console.error("Error updating game:", error);
                            throw error;
                     }
              },
              Delete: async function (id) {
                     try {
                            // Kiểm tra game có tồn tại không
                            const existingGame = await GameApiGameListModel.findByPk(id);
                            if (!existingGame) {
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.NOT_FOUND,
                                          "Game không tồn tại",
                                          TEXT_ENUM.ERROR_FORM.NOT_FOUND
                                   );
                            }

                            // Xóa game (soft delete)
                            await existingGame.destroy();

                            // Xóa cache nếu có
                            const cacheKey = `game_api:get_game:${existingGame.product_type}:${existingGame.game_code}`;
                            if (REDIS) {
                                   await REDIS.delete(cacheKey);
                            }

                            return RESP_DATA.SUCCESS({
                                   message: "Xóa game thành công"
                            });
                     } catch (error) {
                            console.error("Error deleting game:", error);
                            throw error;
                     }
              },
       }
};
