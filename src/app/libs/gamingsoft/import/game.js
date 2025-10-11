// Import script disabled - TCGaming API integration completed
// This script was causing errors with undefined merchant_code and des_key
// Use the main game API service instead

console.log("Import script disabled - TCGaming API integration completed");
process.exit(0);

// Original code commented out to prevent errors
/*
require("module-alias/register");

require("@Loaders/db.connection");

const { GameApiProductListModel } = require("@Models/game_api/config/product_config.model");
const { GameApiGameListModel } = require("@Models/game_api/config/game_config.model");
const GameApiContanst = require("@Utils/contanst/game_api");

const GsApiService = require("../index");
const ConfigApi = require("../test/config");

async function importGame() {
       const GsService = new GsApiService(ConfigApi);

       let countAdded = 0;
       let countExisted = 0;
       let countUpdate = 0;

       const Products = await GameApiProductListModel.findAll();

       for (const product of Products) {
              console.log("product CODE: " + product.product_code + " - " + product.product_type);

              let offset = 0;
              const size = 500;
              let hasMore = true;

              while (hasMore) {
                     const gameAvail = await GsService.getGameList(product.product_type, {
                            size,
                            offset,
                     });
                     const gameList = gameAvail.provider_games;
                     if (!gameList || gameList.length === 0) break;

                     gameList.map(async (game) => {
                            const gameCurrencyGet = game.support_currency.split(",");
                            let gameCurrencySupport = null;
                            const gameCurrency = gameCurrencyGet.find((currency) => {
                                   return GameApiContanst.CURRENCY_ENUM[currency];
                            });
                            if (gameCurrency) gameCurrencySupport = gameCurrency;

                            if (!gameCurrencySupport) return;

                            let gameImport = {};
                            gameImport.product_type = game.product_code;
                            gameImport.product_code = product.product_code;
                            gameImport.game_type = game.game_type;
                            gameImport.game_code = game.game_code;
                            gameImport.game_name = game.game_name;
                            gameImport.status = game.status;
                            gameImport.game_icon = game.image_url;
                            gameImport.description = game.game_name;
                            gameImport.game_currency = gameCurrencySupport;

                            const check = await GameApiGameListModel.findOne({
                                   where: {
                                          product_type: gameImport.product_type,
                                          game_code: gameImport.game_code,
                                   },
                            });

                            if (!check) {
                                   try {
                                          const create = await GameApiGameListModel.create(gameImport);
                                          if (!create) {
                                                 console.log(
                                                        `Failed to create game: ${gameImport.product_code} - ${gameImport.game_name}`,
                                                 );
                                          } else {
                                                 countAdded++;
                                                 console.log(
                                                        `Success to create game: ${gameImport.product_code} - ${gameImport.game_name}`,
                                                 );
                                          }
                                   } catch (error) {
                                          console.log(
                                                 `Failed to create game: ${gameImport.product_code} - ${gameImport.game_name}`,
                                                 error,
                                          );
                                   }
                            } else {
                                   countExisted++;
                                   console.log(`game exit: ${gameImport.product_code} - ${gameImport.game_name}`);

                                   // countUpdate
                                   if (gameImport.status != check.status) {
                                          countUpdate++;
                                          console.log(`game update: ${gameImport.product_code} - ${gameImport.game_name}`);
                                          check.status = gameImport.status;
                                          await check.save();
                                   }
                            }
                     });

                     if (gameList.length < size) {
                            hasMore = false;
                     } else {
                            offset += size;
                     }
              }

              // break;
       }
       console.log('============================');
       console.log(`Tổng số game mới thêm: ${countAdded}`);
       console.log(`Tổng số game đã tồn tại: ${countExisted}`);
       console.log(`Tổng số game đã cập nhật: ${countUpdate}`);
       console.log('============================');
}

importGame();
