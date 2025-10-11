const env = require("@Env");
const md5 = require("md5");
const { GameApiConfigModel } = require("@Models/game_api/config/api_config.model");
const { GameApiProductListModel } = require("@Models/game_api/config/product_config.model");
const { GameApiGameListModel } = require("@Models/game_api/config/game_config.model");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const GameApiMessageContanst = require("@Utils/contanst/game_api/contanst");
const GameApiContanst = require("@Utils/contanst/game_api");
const { GameApiUserFavoriteModel } = require("@Models/game_api/game_favorites.model");
const GsApiService = require("@Libs/gamingsoft");
const SEAMLESS = GameApiMessageContanst;
const CURRENCY_RATE = GameApiContanst.CURRENCY_RATE;
const CURRENCY_ENUM = GameApiContanst.CURRENCY_ENUM;

const checkSign = (request_time, OPERATOR_CODE, SCRET_KEY, method) => {
       const signGen = md5(OPERATOR_CODE + request_time + method + SCRET_KEY);
       return signGen;
};

module.exports = {
       GameList: async (
              user,
              page = 1,
              limit = 10,
              sort = "ASC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) => {
              const [total, data] = await Promise.all([
                     GameApiGameListModel.count({ where: match, distinct }), // Count query
                     GameApiGameListModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              const data_success = await Promise.all(
                     data.map(async (item) => {
                            item = item.get({ plain: true });
                            const check = await GameApiUserFavoriteModel.findOne({
                                   where: {
                                          uid: user.id,
                                          game_code: item.game_code,
                                          product_type: item.product_type,
                                   },
                            });
                            return {
                                   ...item,
                                   is_favorite: !!check,
                            };
                     }),
              );

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
              });
       },
       GetFavoriteList: async (user, product_type) => {
              const data = await GameApiUserFavoriteModel.findAll({
                     where: { uid: user.id, product_type },
              });
              const data_success = await Promise.all(
                     data.map(async (item) => {
                            item = item.get({ plain: true });
                            const check = await GameApiGameListModel.findOne({
                                   where: {
                                          game_code: item.game_code,
                                          product_type: item.product_type,
                                   },
                            });
                            return {
                                   ...item,
                                   is_favorite: !!check,
                                   ...check.get({ plain: true }),
                            };
                     }),
              );
              return RESP_DATA.SUCCESS(data_success);
       },
       AddToFavorite: async (user, data) => {
              try {
                     const { product_type, game_code } = data;
                     const check = await GameApiUserFavoriteModel.findOne({
                            where: { uid: user.id, game_code, product_type },
                     });
                     if (check)
                            return RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                   "Trò chơi đã tồn tại trong danh sách yêu thích!",
                            );
                     await GameApiUserFavoriteModel.addFavorite(user.id, game_code, product_type);
                     return RESP_DATA.SUCCESS("Đã thêm vào yêu thích!");
              } catch (error) {
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                     );
              }
       },
       RemoveFavorite: async (user, data) => {
              try {
                     const { product_type, game_code } = data;
                     const check = await GameApiUserFavoriteModel.findOne({
                            where: { uid: user.id, game_code, product_type },
                     });
                     if (!check)
                            return RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                   TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                   "Trò chơi không tồn tại trong danh sách yêu thích!",
                            );
                     await GameApiUserFavoriteModel.removeFavorite(user.id, game_code, product_type);
                     return RESP_DATA.SUCCESS("Đã xóa khỏi yêu thích!");
              } catch (error) {
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                     );
              }
       },
       LaunchGame: async (user, data) => {
              try {
                     const { product_type, game_code } = data;
                     const game = await GameApiGameListModel.findOne({
                            where: {
                                   product_type,
                                   game_code,
                            },
                     });
                     if (!game) return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     if (game.is_mainternance)
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     if (game.status !== GameApiGameListModel.STATUS_ENUM.ACTIVATED)
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, "Trò chơi đang được bảo trì!");
                     const product = await GameApiProductListModel.findOne({
                            where: { product_type },
                     });
                     if (!product)
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     const apiConfig = await GameApiConfigModel.findOne({
                            where: { api_name: product.product_api },
                     });
                     if (!apiConfig)
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     const GsService = new GsApiService(apiConfig.api_config);
                     let getGame = await GsService.getLaunchGame(
                            product.product_type,
                            game.game_code,
                            game.game_type, // game type
                            game.game_currency,
                            user.username,
                            `https://i.${env.APP_URL}`,
                     );

                     // save play counter
                     game.play_count += 1;
                     game.save();

                     return RESP_DATA.SUCCESS(getGame);
              } catch (error) {
                     return error;
              }
       },
       // callback webhook - TCGaming doesn't use webhooks like GamingSoft
       Webhook: {
              Balance: async (req, res) => {
                     console.log("TCGaming Balance Callback - Full Request Body:", JSON.stringify(req.body, null, 2));

                     // TCGaming doesn't use webhook callbacks like GamingSoft
                     // Instead, it uses direct API calls for balance checking
                     // This endpoint is kept for compatibility but returns error
                     
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });

                     let b_response = [];
                     for (let batchIndex = 0; batchIndex < batch_requests.length; batchIndex++) {
                            const b_request = batch_requests[batchIndex];
                            const { member_account, product_code, game_type, transactions } = b_request;

                            if (!Object.values(CURRENCY_ENUM).includes(currency)) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                   };
                                   continue;
                            }

                            if (
                                   checkSign(
                                          request_time,
                                          getApiConfig.operator_code,
                                          getApiConfig.secret_key,
                                          "getbalance",
                                   ) != sign
                            ) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.INVALID_SIGNATURE,
                                          message: SEAMLESS.RESPONSE.MESSAGE.INVALID_SIGNATURE,
                                   };
                                   continue;
                            }

                            const user = await AppUserModel.findOne({
                                   where: { username: member_account },
                                   attributes: ["username", "balance"],
                            });
                            if (!user) {
                                   b_response[batchIndex] = {
                                          code: SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST,
                                          message: SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST,
                                   };
                                   continue;
                            }

                            b_response[batchIndex] = {
                                   member_account: user.username,
                                   product_code: product_code,
                                   balance: user.balance / CURRENCY_RATE[currency],
                                   code: 0,
                                   message: SEAMLESS.RESPONSE.MESSAGE.SUCCESS,
                            };
                     }

                     const response = {
                            code: 0,
                            message: "",
                            data: b_response.map((item) => ({
                                   ...item,
                                   code: item.code ?? 0,
                                   message: item.message ?? "",
                            })),
                     }

                     // console.log("Balance Response:");
                     console.log(response);

                     return res.status(200).json(response);
              },
              Withdraw: async (req, res) => {
                     console.log("Withdraw Callback:");
                     console.log(JSON.stringify(req.body));
                     // console.log(req.body);
                     const { operator_code, currency, request_time, sign, batch_requests } = req.body;

                     const getApiConfig = await GameApiConfigModel.getApiConfigByOperatorCode(operator_code);

                     if (!getApiConfig)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INCORRECT_AGENT_KEY,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INCORRECT_AGENT_KEY,
                                   balance: 0,
                            });

                     if (!currency)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INVALID_PARAMER,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INVALID_PARAMER,
                                   balance: 0,
                            });

                     let b_response = [];
                     for (let batchIndex = 0; batchIndex < batch_requests.length; batchIndex++) {
                            const b_request = batch_requests[batchIndex];
                            const { member_account, product_code, game_type, transactions } = b_request;

                            // Check invalid currency
                            if (!Object.values(CURRENCY_ENUM).includes(currency)) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                   };
                                   continue;
                            }

                            // Check invalid sign
                            if (
                                   checkSign(
                                          request_time,
                                          getApiConfig.operator_code,
                                          getApiConfig.secret_key,
                                          "withdraw",
                                   ) != sign
                            ) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.INVALID_SIGNATURE,
                                          message: SEAMLESS.RESPONSE.MESSAGE.INVALID_SIGNATURE,
                                   };
                                   continue;
                            }

                            // Check invalid member
                            const user = await AppUserModel.findOne({
                                   where: { username: member_account },
                            });
                            if (!user) {
                                   b_response[batchIndex] = {
                                          code: SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST,
                                          message: SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST,
                                   };
                                   continue;
                            }

                            const before_balance = user.balance / CURRENCY_RATE[currency];
                            let batchError = null;

                            for (const trans of transactions) {
                                   try {
                                          switch (trans.action) {
                                                 case GameApiContanst.BET_ACTION_ENUM.BET:
                                                        if (
                                                               user.balance / CURRENCY_RATE[currency] <
                                                               Number(trans.valid_bet_amount)
                                                        ) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      balance: before_balance,
                                                                      code: SEAMLESS.RESPONSE.CODE.INSUFFICIENT_BALANCE,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .INSUFFICIENT_BALANCE,
                                                               };
                                                               break;
                                                        }
                                                        const betRecordBet = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (!!betRecordBet) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE
                                                                             .DUPLICATE_TRANSACTION,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .DUPLICATE_TRANSACTION,
                                                               };
                                                               break;
                                                        }
                                                        let betImport = {};
                                                        betImport.uid = user.id;
                                                        betImport.username = user.username;
                                                        betImport.operator_code = operator_code;
                                                        betImport.product_type = product_code;
                                                        betImport.game_type = game_type;
                                                        betImport.game_code = trans.game_code;
                                                        betImport.currency = currency;
                                                        betImport.trans_id = trans.id;
                                                        betImport.amount =
                                                               Number(trans.amount) * CURRENCY_RATE[currency];
                                                        betImport.bet_amount =
                                                               Number(trans.bet_amount) * CURRENCY_RATE[currency];
                                                        betImport.valid_bet_amount =
                                                               Number(trans.valid_bet_amount) * CURRENCY_RATE[currency];
                                                        betImport.prize_amount =
                                                               Number(trans.prize_amount) * CURRENCY_RATE[currency];
                                                        betImport.tip_amount =
                                                               Number(trans.tip_amount) * CURRENCY_RATE[currency];
                                                        betImport.action =
                                                               GameApiBetOrderModel.ACTION_ENUM[trans.action];
                                                        betImport.wager_code = trans.wager_code;
                                                        betImport.wager_status = trans.wager_status;
                                                        betImport.payload = trans.payload || "{}";
                                                        betImport.settled_at = trans.settled_at || null;
                                                        await GameApiBetOrderModel.create(betImport);
                                                        // change user balance
                                                        const beforeBalanceBet = user.balance;
                                                        user.balance += Number(trans.amount) * CURRENCY_RATE[currency];
                                                        await user.save();

                                                        // Lưu balance fluctuation record
                                                        const amountBet = Number(trans.amount) * CURRENCY_RATE[currency];
                                                        const isWinBet = amountBet > 0;
                                                        await AppUserBalanceFluctModel.createBalaceFluct(
                                                               null, // admin_uid
                                                               null, // admin_username
                                                               user.id, // uid
                                                               user.username, // username
                                                               isWinBet ? AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS : AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS, // action_type
                                                               AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_BET, // type
                                                               AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                                                               null, // game_type
                                                               null, // room_code
                                                               null, // session
                                                               Math.abs(amountBet), // amount (luôn dương)
                                                               beforeBalanceBet, // before_balance
                                                               user.balance, // after_balance
                                                               `Game API Bet - Wager: ${trans.wager_code}, Game: ${trans.game_code}` // note
                                                        );
                                                        break;

                                                 case GameApiContanst.BET_ACTION_ENUM.SETTLED:
                                                        const betRecord = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (!betRecord) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: 0,
                                                                      message: "Success",
                                                               };
                                                               break;
                                                        }
                                                        if (
                                                               betRecord.action ==
                                                               GameApiBetOrderModel.ACTION_ENUM.SETTLED
                                                        ) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      balance: before_balance,
                                                                      code: SEAMLESS.RESPONSE.CODE
                                                                             .DUPLICATE_TRANSACTION,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .DUPLICATE_TRANSACTION,
                                                               };
                                                               break;
                                                        }
                                                        betRecord.amount =
                                                               Number(trans.amount) * CURRENCY_RATE[currency];
                                                        betRecord.bet_amount =
                                                               Number(trans.bet_amount) * CURRENCY_RATE[currency];
                                                        betRecord.valid_bet_amount =
                                                               Number(trans.valid_bet_amount) * CURRENCY_RATE[currency];
                                                        betRecord.prize_amount =
                                                               Number(trans.prize_amount) * CURRENCY_RATE[currency];
                                                        betRecord.tip_amount =
                                                               Number(trans.tip_amount) * CURRENCY_RATE[currency];
                                                        betRecord.action =
                                                               BetGameHistoryModel.ACTION_ENUM[trans.action];
                                                        betRecord.wager_status = trans.wager_status;
                                                        betRecord.payload = trans.payload || betRecord.payload;
                                                        betRecord.settled_at = trans.settled_at;

                                                        await betRecord.save();
                                                        // change user balance
                                                        const beforeBalanceSettled = user.balance;
                                                        user.balance += Number(trans.amount) * CURRENCY_RATE[currency];
                                                        await user.save();

                                                        // Lưu balance fluctuation record
                                                        const amountSettled = Number(trans.amount) * CURRENCY_RATE[currency];
                                                        const isWinSettled = amountSettled > 0;
                                                        await AppUserBalanceFluctModel.createBalaceFluct(
                                                               null, // admin_uid
                                                               null, // admin_username
                                                               user.id, // uid
                                                               user.username, // username
                                                               isWinSettled ? AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS : AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS, // action_type
                                                               isWinSettled ? AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_WIN : AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_LOSE, // type
                                                               AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                                                               null, // game_type
                                                               null, // room_code
                                                               null, // session
                                                               Math.abs(amountSettled), // amount (luôn dương)
                                                               beforeBalanceSettled, // before_balance
                                                               user.balance, // after_balance
                                                               `Game API Settled - Wager: ${trans.wager_code}, Game: ${trans.game_code}` // note
                                                        );
                                                        break;

                                                 default:
                                                        batchError = {
                                                               member_account: user.username,
                                                               product_code: product_code,
                                                               balance: before_balance,
                                                               code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                               message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                                        };
                                                        break;
                                          }
                                   } catch (error) {
                                          batchError = {
                                                 member_account: user.username,
                                                 product_code: product_code,
                                                 balance: before_balance,
                                                 code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                 message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                          };
                                          break;
                                   }
                                   if (batchError) break;
                            }
                            if (batchError) {
                                   b_response[batchIndex] = batchError;
                            } else {
                                   b_response[batchIndex] = {
                                          member_account: user.username,
                                          product_code: product_code,
                                          balance: user.balance / CURRENCY_RATE[currency],
                                          before_balance: before_balance,
                                          code: 0,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SUCCESS,
                                   };
                            }
                     }

                     return res.status(200).json({
                            code: 0,
                            message: "",
                            data: b_response.map((item) => ({
                                   ...item,
                                   code: item.code ?? 0,
                                   message: item.message ?? "",
                            })),
                     });
              },
              Deposit: async (req, res) => {
                     console.log("Deposit Callback:");
                     console.log(JSON.stringify(req.body));

                     const { operator_code, currency, request_time, sign, batch_requests } = req.body;

                     const getApiConfig = await GameApiConfigModel.getApiConfigByOperatorCode(operator_code);

                     if (!getApiConfig)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INCORRECT_AGENT_KEY,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INCORRECT_AGENT_KEY,
                                   balance: 0,
                            });

                     if (!currency)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INVALID_PARAMER,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INVALID_PARAMER,
                                   balance: 0,
                            });

                     let b_response = [];
                     for (let batchIndex = 0; batchIndex < batch_requests.length; batchIndex++) {
                            const b_request = batch_requests[batchIndex];
                            const { member_account, product_code, game_type, transactions } = b_request;

                            // Check invalid currency
                            if (!Object.values(CURRENCY_ENUM).includes(currency)) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                   };
                                   continue;
                            }

                            // Check invalid sign
                            if (
                                   checkSign(
                                          request_time,
                                          getApiConfig.operator_code,
                                          getApiConfig.secret_key,
                                          "deposit",
                                   ) != sign
                            ) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.INVALID_SIGNATURE,
                                          message: SEAMLESS.RESPONSE.MESSAGE.INVALID_SIGNATURE,
                                   };
                                   continue;
                            }

                            // Check invalid member
                            const user = await AppUserModel.findOne({
                                   where: { username: member_account },
                            });
                            if (!user) {
                                   b_response[batchIndex] = {
                                          code: SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST,
                                          message: SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST,
                                   };
                                   continue;
                            }

                            const before_balance = user.balance / CURRENCY_RATE[currency];
                            let batchError = null;
                            // Lưu wager_code đã tạo trong batch này để xử lý tuần tự
                            let batchWagerCodes = {};

                            for (const trans of transactions) {
                                   try {
                                          switch (trans.action) {
                                                 case GameApiContanst.BET_ACTION_ENUM.BET:
                                                        // Kiểm tra duplicate wager_code trong DB hoặc trong batch
                                                        const betRecordBet = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (betRecordBet || batchWagerCodes[trans.wager_code]) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE
                                                                             .DUPLICATE_TRANSACTION,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .DUPLICATE_TRANSACTION,
                                                               };
                                                               break;
                                                        }
                                                        // Tạo mới wager_code trong batch
                                                        let betImport = {};
                                                        betImport.uid = user.id;
                                                        betImport.username = user.username;
                                                        betImport.operator_code = operator_code;
                                                        betImport.product_type = product_code;
                                                        betImport.game_type = game_type;
                                                        betImport.game_code = trans.game_code;
                                                        betImport.currency = currency;
                                                        betImport.trans_id = trans.id;
                                                        betImport.amount =
                                                               Number(trans.amount) * CURRENCY_RATE[currency];
                                                        betImport.bet_amount =
                                                               Number(trans.bet_amount) * CURRENCY_RATE[currency];
                                                        betImport.valid_bet_amount =
                                                               Number(trans.valid_bet_amount) * CURRENCY_RATE[currency];
                                                        betImport.prize_amount =
                                                               Number(trans.prize_amount) * CURRENCY_RATE[currency];
                                                        betImport.tip_amount =
                                                               Number(trans.tip_amount) * CURRENCY_RATE[currency];
                                                        betImport.action =
                                                               GameApiBetOrderModel.ACTION_ENUM[trans.action];
                                                        betImport.wager_code = trans.wager_code;
                                                        betImport.wager_status = trans.wager_status;
                                                        betImport.payload = trans.payload || "{}";
                                                        betImport.settled_at = trans.settled_at || null;
                                                        await GameApiBetOrderModel.create(betImport);
                                                        // Lưu wager_code vào batch
                                                        batchWagerCodes[trans.wager_code] = true;
                                                        // change user balance
                                                        const beforeBalanceDepositBet = user.balance;
                                                        user.balance += Number(trans.amount) * CURRENCY_RATE[currency];
                                                        await user.save();

                                                        // Lưu balance fluctuation record
                                                        const amountDepositBet = Number(trans.amount) * CURRENCY_RATE[currency];
                                                        const isWinDepositBet = amountDepositBet > 0;
                                                        await AppUserBalanceFluctModel.createBalaceFluct(
                                                               null, // admin_uid
                                                               null, // admin_username
                                                               user.id, // uid
                                                               user.username, // username
                                                               isWinDepositBet ? AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS : AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS, // action_type
                                                               AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_BET, // type
                                                               AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                                                               null, // game_type
                                                               null, // room_code
                                                               null, // session
                                                               Math.abs(amountDepositBet), // amount (luôn dương)
                                                               beforeBalanceDepositBet, // before_balance
                                                               user.balance, // after_balance
                                                               `Game API Deposit Bet - Wager: ${trans.wager_code}, Game: ${trans.game_code}` // note
                                                        );
                                                        break;
                                                 case GameApiContanst.BET_ACTION_ENUM.SETTLED:
                                                        // Kiểm tra wager_code trong DB hoặc vừa tạo trong batch
                                                        let betRecord = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (!betRecord && !batchWagerCodes[trans.wager_code]) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      code: 0,
                                                                      message: "Success",
                                                               };
                                                               break;
                                                        }
                                                        if (
                                                               betRecord &&
                                                               betRecord.action ==
                                                               GameApiBetOrderModel.ACTION_ENUM.SETTLED
                                                        ) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      balance: before_balance,
                                                                      code: SEAMLESS.RESPONSE.CODE
                                                                             .DUPLICATE_TRANSACTION,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .DUPLICATE_TRANSACTION,
                                                               };
                                                               break;
                                                        }
                                                        if (betRecord) {
                                                               betRecord.amount =
                                                                      Number(trans.amount) * CURRENCY_RATE[currency];
                                                               betRecord.bet_amount =
                                                                      Number(trans.bet_amount) *
                                                                      CURRENCY_RATE[currency];
                                                               betRecord.valid_bet_amount =
                                                                      Number(trans.valid_bet_amount) *
                                                                      CURRENCY_RATE[currency];
                                                               betRecord.prize_amount =
                                                                      Number(trans.prize_amount) *
                                                                      CURRENCY_RATE[currency];
                                                               betRecord.tip_amount =
                                                                      Number(trans.tip_amount) *
                                                                      CURRENCY_RATE[currency];
                                                               betRecord.action =
                                                                      GameApiBetOrderModel.ACTION_ENUM[trans.action];
                                                               betRecord.wager_status = trans.wager_status;
                                                               betRecord.payload = trans.payload || betRecord.payload;
                                                               betRecord.settled_at = trans.settled_at;
                                                               await betRecord.save();
                                                        }
                                                        // change user balance
                                                        const beforeBalanceDepositSettled = user.balance;
                                                        user.balance += Number(trans.amount) * CURRENCY_RATE[currency];
                                                        await user.save();

                                                        // Lưu balance fluctuation record
                                                        const amountDepositSettled = Number(trans.amount) * CURRENCY_RATE[currency];
                                                        const isWinDepositSettled = amountDepositSettled > 0;
                                                        await AppUserBalanceFluctModel.createBalaceFluct(
                                                               null, // admin_uid
                                                               null, // admin_username
                                                               user.id, // uid
                                                               user.username, // username
                                                               isWinDepositSettled ? AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS : AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS, // action_type
                                                               isWinDepositSettled ? AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_WIN : AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_LOSE, // type
                                                               AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                                                               null, // game_type
                                                               null, // room_code
                                                               null, // session
                                                               Math.abs(amountDepositSettled), // amount (luôn dương)
                                                               beforeBalanceDepositSettled, // before_balance
                                                               user.balance, // after_balance
                                                               `Game API Deposit Settled - Wager: ${trans.wager_code}, Game: ${trans.game_code}` // note
                                                        );
                                                        break;

                                                 case GameApiContanst.BET_ACTION_ENUM.CANCEL:
                                                        // Kiểm tra wager_code trong DB hoặc vừa tạo trong batch
                                                        let betRecordCancel = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (!betRecordCancel && !batchWagerCodes[trans.wager_code]) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE.BET_DOES_NOT_EXIST,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .BET_DOES_NOT_EXIST,
                                                               };
                                                               break;
                                                        }
                                                        // Nếu wager_code đã CANCEL rồi thì trả về duplicate
                                                        if (
                                                               betRecordCancel &&
                                                               betRecordCancel.action ==
                                                               GameApiBetOrderModel.ACTION_ENUM.CANCEL
                                                        ) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE
                                                                             .DUPLICATE_TRANSACTION,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .DUPLICATE_TRANSACTION,
                                                               };
                                                               break;
                                                        }
                                                        if (betRecordCancel) {
                                                               betRecordCancel.action =
                                                                      GameApiBetOrderModel.ACTION_ENUM.CANCEL;
                                                               betRecordCancel.wager_status = trans.wager_status;
                                                               betRecordCancel.payload =
                                                                      trans.payload || betRecordCancel.payload;
                                                               betRecordCancel.settled_at = trans.settled_at;
                                                               await betRecordCancel.save();
                                                        }
                                                        // change user balance (CANCEL phải cộng tiền lại)
                                                        const beforeBalanceDepositCancel = user.balance;
                                                        user.balance += Number(trans.amount) * CURRENCY_RATE[currency];
                                                        await user.save();

                                                        // Lưu balance fluctuation record
                                                        await AppUserBalanceFluctModel.createBalaceFluct(
                                                               null, // admin_uid
                                                               null, // admin_username
                                                               user.id, // uid
                                                               user.username, // username
                                                               AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS, // action_type
                                                               AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_CANCEL_BET, // type
                                                               AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                                                               null, // game_type
                                                               null, // room_code
                                                               null, // session
                                                               Number(trans.amount) * CURRENCY_RATE[currency], // amount
                                                               beforeBalanceDepositCancel, // before_balance
                                                               user.balance, // after_balance
                                                               `Game API Deposit Cancel - Wager: ${trans.wager_code}, Game: ${trans.game_code}` // note
                                                        );
                                                        break;

                                                 case GameApiContanst.BET_ACTION_ENUM.ROLLBACK:
                                                        // Kiểm tra wager_code trong DB hoặc vừa tạo trong batch
                                                        let betRecordRollback = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (!betRecordRollback && !batchWagerCodes[trans.wager_code]) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE.BET_DOES_NOT_EXIST,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE.BET_DOES_NOT_EXIST,
                                                               };
                                                               break;
                                                        }
                                                        if (betRecordRollback) {
                                                               betRecordRollback.action =
                                                                      GameApiBetOrderModel.ACTION_ENUM.ROLLBACK;
                                                               betRecordRollback.wager_status = trans.wager_status;
                                                               betRecordRollback.payload =
                                                                      trans.payload || betRecordRollback.payload;
                                                               betRecordRollback.settled_at = trans.settled_at;
                                                               await betRecordRollback.save();
                                                        }
                                                        // change user balance (ROLLBACK phải cộng tiền lại - hoàn lại tiền cược)
                                                        const beforeBalanceDepositRollback = user.balance;
                                                        user.balance += Number(trans.amount) * CURRENCY_RATE[currency];
                                                        await user.save();

                                                        // Lưu balance fluctuation record
                                                        await AppUserBalanceFluctModel.createBalaceFluct(
                                                               null, // admin_uid
                                                               null, // admin_username
                                                               user.id, // uid
                                                               user.username, // username
                                                               AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS, // action_type
                                                               AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_REFURN_BET, // type
                                                               AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                                                               null, // game_type
                                                               null, // room_code
                                                               null, // session
                                                               Number(trans.amount) * CURRENCY_RATE[currency], // amount
                                                               beforeBalanceDepositRollback, // before_balance
                                                               user.balance, // after_balance
                                                               `Game API Deposit Rollback - Wager: ${trans.wager_code}, Game: ${trans.game_code}` // note
                                                        );
                                                        break;

                                                 default:
                                                        batchError = {
                                                               member_account: user.username,
                                                               product_code: product_code,
                                                               balance: before_balance,
                                                               code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                               message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                                        };
                                                        break;
                                          }
                                   } catch (error) {
                                          batchError = {
                                                 member_account: user.username,
                                                 product_code: product_code,
                                                 balance: before_balance,
                                                 code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                 message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                          };
                                          break;
                                   }
                                   if (batchError) break;
                            }
                            if (batchError) {
                                   b_response[batchIndex] = batchError;
                            } else {
                                   b_response[batchIndex] = {
                                          member_account: user.username,
                                          product_code: product_code,
                                          balance: user.balance / CURRENCY_RATE[currency],
                                          before_balance: before_balance,
                                          code: 0,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SUCCESS,
                                   };
                            }
                     }

                     let allError1000 =
                            b_response.length > 0 &&
                            b_response.every((item) => item.code === SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST);
                     return res.status(200).json({
                            code: allError1000 ? SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST : 0,
                            message: allError1000 ? SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST : "",
                            data: b_response,
                     });
              },
              Transfer: async (req, res) => {
                     // console.log("Transfer Callback:");
                     // console.log(JSON.stringify(req.body));
                     const { operator_code, currency, request_time, sign, batch_requests } = req.body;
                     // Có thể dùng lại logic như Deposit/Withdraw, kiểm tra sign, member, currency, v.v.
                     // Hiện tại chưa có logic chi tiết, placeholder trả về lỗi chưa hỗ trợ
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "Not implemented",
                     });
              },
              Rollback: async (req, res) => {
                     // console.log("Rollback Callback:");
                     // console.log(JSON.stringify(req.body));
                     const { operator_code, currency, request_time, sign, batch_requests } = req.body;
                     // Có thể dùng lại logic như Deposit/Withdraw, kiểm tra sign, member, currency, v.v.
                     // Hiện tại chưa có logic chi tiết, placeholder trả về lỗi chưa hỗ trợ
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "Not implemented",
                     });
              },
              Cancel: async (req, res) => {
                     // console.log("Cancel Callback:");
                     // console.log(JSON.stringify(req.body));
                     const { operator_code, currency, request_time, sign, batch_requests } = req.body;
                     const getApiConfig = await GameApiConfigModel.getApiConfigByOperatorCode(operator_code);
                     if (!getApiConfig)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INCORRECT_AGENT_KEY,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INCORRECT_AGENT_KEY,
                                   balance: 0,
                            });
                     if (!currency)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INVALID_PARAMER,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INVALID_PARAMER,
                                   balance: 0,
                            });
                     let b_response = [];
                     for (let batchIndex = 0; batchIndex < batch_requests.length; batchIndex++) {
                            const b_request = batch_requests[batchIndex];
                            const { member_account, product_code, game_type, transactions } = b_request;
                            if (!Object.values(CURRENCY_ENUM).includes(currency)) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                   };
                                   continue;
                            }
                            if (
                                   checkSign(
                                          request_time,
                                          getApiConfig.operator_code,
                                          getApiConfig.secret_key,
                                          "cancel",
                                   ) != sign
                            ) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.INVALID_SIGNATURE,
                                          message: SEAMLESS.RESPONSE.MESSAGE.INVALID_SIGNATURE,
                                   };
                                   continue;
                            }
                            const user = await AppUserModel.findOne({
                                   where: { username: member_account },
                            });
                            if (!user) {
                                   b_response[batchIndex] = {
                                          code: SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST,
                                          message: SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST,
                                   };
                                   continue;
                            }
                            const before_balance = user.balance / CURRENCY_RATE[currency];
                            let batchError = null;
                            for (const trans of transactions) {
                                   try {
                                          switch (trans.action) {
                                                 case GameApiContanst.BET_ACTION_ENUM.CANCEL:
                                                        const betRecordCancel = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (!betRecordCancel) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE.BET_DOES_NOT_EXIST,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .BET_DOES_NOT_EXIST,
                                                               };
                                                               break;
                                                        }
                                                        if (
                                                               betRecordCancel.action ==
                                                               GameApiBetOrderModel.ACTION_ENUM.CANCEL
                                                        ) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE
                                                                             .DUPLICATE_TRANSACTION,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .DUPLICATE_TRANSACTION,
                                                               };
                                                               break;
                                                        }
                                                        // Cập nhật trạng thái betRecordCancel thành CANCEL nếu cần
                                                        betRecordCancel.action =
                                                               GameApiBetOrderModel.ACTION_ENUM.CANCEL;
                                                        betRecordCancel.wager_status = trans.wager_status;
                                                        betRecordCancel.payload =
                                                               trans.payload || betRecordCancel.payload;
                                                        betRecordCancel.settled_at = trans.settled_at;
                                                        await betRecordCancel.save();
                                                        // Có thể hoàn tiền nếu cần
                                                        break;
                                                 default:
                                                        batchError = {
                                                               member_account: user.username,
                                                               product_code: product_code,
                                                               balance: before_balance,
                                                               code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                               message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                                        };
                                                        break;
                                          }
                                   } catch (error) {
                                          batchError = {
                                                 member_account: user.username,
                                                 product_code: product_code,
                                                 balance: before_balance,
                                                 code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                 message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                          };
                                          break;
                                   }
                                   if (batchError) break;
                            }
                            if (batchError) {
                                   b_response[batchIndex] = batchError;
                            } else {
                                   b_response[batchIndex] = {
                                          member_account: user.username,
                                          product_code: product_code,
                                          balance: user.balance / CURRENCY_RATE[currency],
                                          before_balance: before_balance,
                                          code: 0,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SUCCESS,
                                   };
                            }
                     }
                     return res.status(200).json({
                            code: 0,
                            message: "",
                            data: b_response,
                     });
              },
              Pushbet: async (req, res) => {
                     // console.log("Pushbet Callback:");
                     // console.log(JSON.stringify(req.body));

                     const { operator_code, currency, request_time, sign, batch_requests } = req.body;
                     const getApiConfig = await GameApiConfigModel.getApiConfigByOperatorCode(operator_code);
                     if (!getApiConfig)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INCORRECT_AGENT_KEY,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INCORRECT_AGENT_KEY,
                                   balance: 0,
                            });
                     if (!currency)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INVALID_PARAMER,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INVALID_PARAMER,
                                   balance: 0,
                            });
                     let b_response = [];
                     for (let batchIndex = 0; batchIndex < batch_requests.length; batchIndex++) {
                            const b_request = batch_requests[batchIndex];
                            const { member_account, product_code, game_type, transactions } = b_request;
                            if (!Object.values(CURRENCY_ENUM).includes(currency)) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                   };
                                   continue;
                            }
                            if (
                                   checkSign(
                                          request_time,
                                          getApiConfig.operator_code,
                                          getApiConfig.secret_key,
                                          "pushbet",
                                   ) != sign
                            ) {
                                   b_response[batchIndex] = {
                                          member_account: member_account,
                                          product_code: product_code,
                                          balance: 0,
                                          code: SEAMLESS.RESPONSE.CODE.INVALID_SIGNATURE,
                                          message: SEAMLESS.RESPONSE.MESSAGE.INVALID_SIGNATURE,
                                   };
                                   continue;
                            }
                            const user = await AppUserModel.findOne({
                                   where: { username: member_account },
                            });
                            if (!user) {
                                   b_response[batchIndex] = {
                                          code: SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST,
                                          message: SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST,
                                   };
                                   continue;
                            }
                            const before_balance = user.balance / CURRENCY_RATE[currency];
                            let batchError = null;
                            for (const trans of transactions) {
                                   try {
                                          switch (trans.action) {
                                                 case GameApiContanst.BET_ACTION_ENUM.PUSHBET:
                                                        // Logic xử lý pushbet nếu có
                                                        // Nếu wager_code đã tồn tại thì duplicate
                                                        const betRecordPush = await GameApiBetOrderModel.findOne({
                                                               where: {
                                                                      wager_code: trans.wager_code,
                                                               },
                                                        });
                                                        if (!!betRecordPush) {
                                                               batchError = {
                                                                      member_account: user.username,
                                                                      product_code: product_code,
                                                                      before_balance: before_balance,
                                                                      balance: user.balance / CURRENCY_RATE[currency],
                                                                      code: SEAMLESS.RESPONSE.CODE
                                                                             .DUPLICATE_TRANSACTION,
                                                                      message: SEAMLESS.RESPONSE.MESSAGE
                                                                             .DUPLICATE_TRANSACTION,
                                                               };
                                                               break;
                                                        }
                                                        // Nếu wager_code không tồn tại thì tạo mới
                                                        // ... (tùy logic nghiệp vụ)
                                                        break;
                                                 default:
                                                        batchError = {
                                                               member_account: user.username,
                                                               product_code: product_code,
                                                               balance: before_balance,
                                                               code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                               message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                                        };
                                                        break;
                                          }
                                   } catch (error) {
                                          batchError = {
                                                 member_account: user.username,
                                                 product_code: product_code,
                                                 balance: before_balance,
                                                 code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                                                 message: SEAMLESS.RESPONSE.MESSAGE.SERVER_ERROR,
                                          };
                                          break;
                                   }
                                   if (batchError) break;
                            }
                            if (batchError) {
                                   b_response[batchIndex] = batchError;
                            } else {
                                   b_response[batchIndex] = {
                                          member_account: user.username,
                                          product_code: product_code,
                                          balance: user.balance / CURRENCY_RATE[currency],
                                          before_balance: before_balance,
                                          code: 0,
                                          message: SEAMLESS.RESPONSE.MESSAGE.SUCCESS,
                                   };
                            }
                     }
                     return res.status(200).json({
                            code: 0,
                            message: "",
                            data: b_response,
                     });
              },
              Pushbetdata: async (req, res) => {
                     // console.log("Pushbetdata Callback:");
                     // console.log(JSON.stringify(req.body));

                     const { operator_code, wagers, sign, request_time } = req.body;
                     // Lấy config agent
                     const getApiConfig = await GameApiConfigModel.getApiConfigByOperatorCode(operator_code);
                     if (!getApiConfig)
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INCORRECT_AGENT_KEY,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INCORRECT_AGENT_KEY,
                            });
                     // Kiểm tra sign
                     if (
                            checkSign(
                                   request_time,
                                   getApiConfig.operator_code,
                                   getApiConfig.secret_key,
                                   "pushbetdata",
                            ) != sign
                     ) {
                            return res.status(200).json({
                                   code: SEAMLESS.RESPONSE.CODE.INVALID_SIGNATURE,
                                   message: SEAMLESS.RESPONSE.MESSAGE.INVALID_SIGNATURE,
                            });
                     }
                     let b_response = [];
                     for (let batchIndex = 0; batchIndex < wagers.length; batchIndex++) {
                            const wager = wagers[batchIndex];
                            const user = await AppUserModel.findOne({
                                   where: { username: wager.member_account },
                            });
                            if (!user) {
                                   b_response[batchIndex] = {
                                          code: SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST,
                                          message: SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST,
                                          before_balance: 0.0,
                                          balance: 0.0,
                                   };
                                   continue;
                            }
                            // ... xử lý logic pushbetdata thành công nếu cần
                            b_response[batchIndex] = {
                                   code: 0,
                                   message: "",
                            };
                     }
                     let allError1000 =
                            b_response.length > 0 &&
                            b_response.every((item) => item.code === SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST);
                     return res.status(200).json({
                            code: allError1000 ? SEAMLESS.RESPONSE.CODE.MEMBER_NOT_EXIST : 0,
                            message: allError1000 ? SEAMLESS.RESPONSE.MESSAGE.MEMBER_NOT_EXIST : "",
                            data: b_response,
                     });
              },
       },
};
