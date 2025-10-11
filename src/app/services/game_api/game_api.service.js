const env = require("@Env");
const md5 = require("md5");
const axios = require("axios");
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

// Import response helpers
const RESP_DATA = require("@Utils/response");
const CODE_ENUM = require("@Utils/contanst/code");
const TEXT_ENUM = require("@Utils/contanst/text");

const checkSign = (request_time, OPERATOR_CODE, SCRET_KEY, method) => {
       const signGen = md5(OPERATOR_CODE + request_time + method + SCRET_KEY);
       return signGen;
};

// Test if game URL is accessible
const testGameUrl = async (gameUrl) => {
       try {
              console.log("Testing game URL:", gameUrl);
              const response = await axios.head(gameUrl, { 
                     timeout: 5000,
                     validateStatus: (status) => status < 500 // Accept redirects
              });
              console.log("Game URL test result:", response.status);
              return response.status < 400;
       } catch (error) {
              console.log("Game URL test failed:", error.message);
              return false;
       }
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
              attributes = null,
       ) => {
              // Validate match object để tránh lỗi Sequelize
              console.log("🔍 GameList service - match object:", JSON.stringify(match, null, 2));
              
              // Clean match object - loại bỏ các giá trị không hợp lệ
              const cleanMatch = {};
              Object.keys(match).forEach(key => {
                     const value = match[key];
                     if (value !== null && value !== undefined && value !== '') {
                            cleanMatch[key] = value;
                     }
              });
              
              console.log("✅ Cleaned match object:", JSON.stringify(cleanMatch, null, 2));
              
              // Thêm filter chỉ lấy games ACTIVATED và không maintenance
              cleanMatch.status = GameApiGameListModel.STATUS_ENUM.ACTIVATED;
              cleanMatch.is_mainternance = false;
              
              console.log("🎯 Final match with status filter:", JSON.stringify(cleanMatch, null, 2));
              
              const [total, data] = await Promise.all([
                     GameApiGameListModel.count({ where: cleanMatch, distinct }), // Count query
                     GameApiGameListModel.scope(assocScopes).findAll({
                            // Data query
                            where: cleanMatch,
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
                     console.log("=== LaunchGame START ===");
                     console.log("User:", user.username, "ID:", user.id);
                     console.log("Request data:", JSON.stringify(data, null, 2));
                     
                     const { product_type, game_code } = data;
                     
                     console.log("Looking for game:", { product_type, game_code });
                     const game = await GameApiGameListModel.findOne({
                            where: {
                                   product_type,
                                   game_code,
                            },
                     });
                     
                     if (!game) {
                            console.log("❌ Game not found:", { product_type, game_code });
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     }
                     
                     console.log("✅ Game found:", {
                            id: game.id,
                            name: game.game_name,
                            status: game.status,
                            maintenance: game.is_mainternance,
                            currency: game.game_currency
                     });
                     
                     if (game.is_mainternance) {
                            console.log("❌ Game under maintenance");
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     }
                     
                     if (game.status !== GameApiGameListModel.STATUS_ENUM.ACTIVATED) {
                            console.log("❌ Game not activated, status:", game.status);
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, "Trò chơi đang được bảo trì!");
                     }
                     
                     console.log("Looking for product:", product_type);
                     const product = await GameApiProductListModel.findOne({
                            where: { product_type },
                     });
                     
                     if (!product) {
                            console.log("❌ Product not found:", product_type);
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     }
                     
                     console.log("✅ Product found:", {
                            name: product.product_name,
                            api: product.product_api,
                            currency: product.product_currency
                     });
                     
                     console.log("Looking for API config:", product.product_api);
                     const apiConfig = await GameApiConfigModel.findOne({
                            where: { api_name: product.product_api },
                     });
                     
                     if (!apiConfig) {
                            console.log("❌ API config not found:", product.product_api);
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_PAGE.NOT_FOUND, TEXT_ENUM.ERROR_PAGE.NOT_FOUND);
                     }
                     
                     console.log("✅ API config found:", {
                            api_name: apiConfig.api_name,
                            has_config: !!apiConfig.api_config
                     });
                     
                     console.log("Creating GsService with config...");
                     const GsService = new GsApiService(apiConfig.api_config);
                     
                     // Map product_type cho TCGaming API theo bảng chính thức - COMPLETE MAPPING
                     const tcgProductMapping = {
                            // Tất cả product_types từ database
                            '1002': '2',    // TCG LOTTO
                            '1004': '4',    // AG AsiaGaming
                            '1006': '6',    // MGS MicroGaming
                            '1007': '7',    // Mapping cho 1007
                            '1009': '9',    // TTG ToptrendGaming
                            '1016': '16',   // CQ9
                            '1020': '118',  // WM CASINO
                            '1022': '112',  // SEX SEXY AWC
                            '1027': '27',   // DG DreamGaming
                            '1039': '39',   // PP Pragmatic Play
                            '1043': '43',   // MG Micro Gaming
                            '1046': '47',   // BTI Sports
                            '1052': '52',   // XY 幸运棋牌
                            '1054': '54',   // SBO SBOBET
                            '1055': '55',   // JDB JustDoTheBest
                            '1064': '64',   // LB-KENO
                            '1065': '65',   // CR CROWN SPORTS
                            '1076': '76',   // GPI GamePlayInt
                            '1079': '79',   // BB BBIN
                            '1085': '55',   // JDB (database format) -> TCG 55
                            '1091': '140',  // SA Gaming
                            '1097': '97',   // Mapping cho 1097
                            '1098': '98',   // PG Pocket Games Soft
                            '1102': '102',  // V8 V8 POKERS
                            '1104': '104',  // CMD CMD368体育
                            '1118': '118',  // WM WM CASINO
                            '1138': '138',  // RSG RSG 皇家电子
                            '1140': '140',  // JL JILI 吉利
                            '1141': '141',  // FC FACAI GAMING
                            '1147': '147',  // FTG FunTa Gaming
                            '1149': '149',  // Mapping cho 1149
                            '1157': '157',  // KA KA
                            '1162': '162',  // R88 RiCH88
                            '1172': '172',  // EG4 Evolution
                            '1173': '173',  // PS PLAYSTAR
                            '1174': '174',  // SB Saba Sports
                            '1184': '184',  // BTG Big Time Gaming
                            '1185': '185',  // NLC No Limit City
                            '1193': '193',  // SPB Spribe
                            '1202': '202',  // WS168 WS168 Cockfight
                            '1203': '203',  // AUX AVATAR UX
                            '1240': '240',  // Mapping cho 1240
                            '1241': '241',  // Mapping cho 1241
                            '1420': '420',  // TCG_VNLOTT
                            
                            // Giữ nguyên các format đã đúng TCGaming
                            '2': '2', '4': '4', '6': '6', '7': '7', '9': '9', '16': '16', '27': '27', '39': '39', '43': '43',
                            '47': '47', '52': '52', '54': '54', '55': '55', '64': '64', '65': '65', '76': '76', '79': '79', 
                            '93': '93', '97': '97', '98': '98', '102': '102', '104': '104', '112': '112', '118': '118', 
                            '138': '138', '140': '140', '141': '141', '147': '147', '149': '149', '157': '157', '162': '162',
                            '172': '172', '173': '173', '174': '174', '184': '184', '185': '185', '193': '193', '202': '202',
                            '203': '203', '240': '240', '241': '241', '420': '420', 'tcgaming': 'tcgaming'
                     };
                     
                     const tcgProductType = tcgProductMapping[product.product_type] || product.product_type;
                     console.log(`🔄 TCG API Mapping: ${product.product_type} -> ${tcgProductType}`);
                     
                     console.log("Calling TCGaming API with params:", {
                            username: user.username,
                            product_type: tcgProductType,
                            game_mode: "1",
                            game_code: game.game_code,
                            platform: "html5-desktop"
                     });
                     
                     let getGame = await GsService.getLaunchGame(
                            user.username,
                            tcgProductType,
                            "1", // game mode: 1 = real account, 0 = test account
                            game.game_code, // game code
                            "html5-desktop" // platform
                     );

                     console.log("=== TCGaming API Response ===");
                     console.log("Status:", getGame?.status);
                     console.log("Error:", getGame?.error_desc);
                     console.log("Has game_url:", !!getGame?.game_url);
                     if (getGame?.game_url) {
                            console.log("Game URL length:", getGame.game_url.length);
                            console.log("Game URL preview:", getGame.game_url.substring(0, 100) + "...");
                     }
                     console.log("Full response:", JSON.stringify(getGame, null, 2));

                     // Check if API call was successful
                     if (getGame && getGame.status === 0) {
                            console.log("✅ TCGaming API call successful");
                            
                            // Validate game URL
                            if (!getGame.game_url) {
                                   console.log("❌ No game URL returned from TCGaming");
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_PAGE.NOT_FOUND, 
                                          "Không thể tạo URL trò chơi. Vui lòng thử lại sau."
                                   );
                            }
                            
                            console.log("🔍 Validating game URL format...");
                            // Check if URL is valid
                            try {
                                   const url = new URL(getGame.game_url);
                                   console.log("URL parsed successfully:", {
                                          hostname: url.hostname,
                                          pathname: url.pathname,
                                          hasParams: !!url.search
                                   });
                                   
                                   if (!url.hostname || !url.pathname) {
                                          console.log("❌ Invalid URL format - missing hostname or pathname");
                                          return RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_PAGE.NOT_FOUND, 
                                                 "URL trò chơi không hợp lệ. Vui lòng thử lại sau."
                                          );
                                   }
                            } catch (urlError) {
                                   console.log("❌ URL parsing error:", urlError.message);
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_PAGE.NOT_FOUND, 
                                          "URL trò chơi không hợp lệ. Vui lòng thử lại sau."
                                   );
                            }
                            
                            console.log("✅ Game URL format is valid");
                            
                            // Test if game URL is accessible (tạm thời tắt để debug)
                            console.log("🔍 Skipping URL accessibility test for debugging...");
                            // const isUrlAccessible = await testGameUrl(getGame.game_url);
                            // if (!isUrlAccessible) {
                            //        console.log("❌ Game URL not accessible - server returned error");
                            //        return RESP_DATA.ERROR(
                            //               CODE_ENUM.ERROR_PAGE.NOT_FOUND, 
                            //               "Trò chơi hiện tại không khả dụng. Vui lòng thử lại sau hoặc liên hệ hỗ trợ."
                            //        );
                            // }
                            
                            console.log("✅ Skipping URL test - proceeding with launch");
                            
                            // save play counter
                            console.log("📊 Updating play count...");
                            game.play_count += 1;
                            await game.save();
                            console.log("✅ Play count updated to:", game.play_count);
                            
                            console.log("🎉 LaunchGame SUCCESS - returning game data");
                            
                            // Format response cho client
                            const clientResponse = {
                                   code: 200,
                                   url: getGame.game_url,
                                   content: getGame.content || "",
                                   status: getGame.status,
                                   message: "Game launched successfully"
                            };
                            
                            console.log("📤 Sending to client:", {
                                   code: clientResponse.code,
                                   hasUrl: !!clientResponse.url,
                                   urlLength: clientResponse.url?.length,
                                   urlStart: clientResponse.url?.substring(0, 50) + "...",
                                   content: clientResponse.content,
                                   status: clientResponse.status
                            });
                            
                            return RESP_DATA.SUCCESS(clientResponse);
                     } else {
                            console.log("❌ TCGaming API call failed");
                            // Handle API errors
                            const errorMessage = getGame?.error_desc || "Unknown error";
                            console.log("API Error details:", {
                                   status: getGame?.status,
                                   error_desc: errorMessage,
                                   full_response: getGame
                            });
                            
                            // Handle "User does not exists" error - auto create user
                            if (errorMessage.toLowerCase().includes("user does not exist") || getGame?.status === 15) {
                                   console.log("🔄 User not exists, attempting to create user in TCGaming...");
                                   
                                   try {
                                          // Create user in TCGaming system
                                          const createUserResult = await GsService.createUser(
                                                 user.username,
                                                 "123456" // Default password
                                          );
                                          
                                          console.log("👤 Create user result:", createUserResult);
                                          
                                          if (createUserResult && createUserResult.status === 0) {
                                                 console.log("✅ User created successfully, retrying game launch...");
                                                 
                                                 // Retry launch game after user creation
                                                 getGame = await GsService.getLaunchGame(
                                                        user.username,
                                                        tcgProductType,
                                                        "1", // game mode: 1 = real account
                                                        game.game_code,
                                                        "html5-desktop"
                                                 );
                                                 
                                                 console.log("🔄 Retry launch result:", getGame);
                                                 
                                                 if (getGame && getGame.status === 0 && getGame.game_url) {
                                                        console.log("✅ Game launch successful after user creation");
                                                        
                                                        // Update play count
                                                        game.play_count += 1;
                                                        await game.save();
                                                        
                                                        return RESP_DATA.SUCCESS({
                                                               code: 200,
                                                               url: getGame.game_url,
                                                               content: getGame.content || "",
                                                               status: getGame.status,
                                                               message: "Game launched successfully after user creation"
                                                        });
                                                 }
                                          }
                                   } catch (createError) {
                                          console.log("❌ Failed to create user:", createError.message);
                                   }
                                   
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_PAGE.NOT_FOUND, 
                                          "Không thể tạo tài khoản game. Vui lòng thử lại sau."
                                   );
                            }
                            
                            if (errorMessage.includes("Merchant is not allowed for this product type")) {
                                   console.log("❌ Merchant not allowed for product type");
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_PAGE.NOT_FOUND, 
                                          "Trò chơi này hiện tại không khả dụng. Vui lòng liên hệ admin để được hỗ trợ."
                                   );
                            }
                            
                            console.log("❌ Generic API error - returning error to client");
                            return RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_PAGE.NOT_FOUND, 
                                   `Khởi chạy trò chơi thất bại: ${errorMessage}`
                            );
                     }
              } catch (error) {
                     console.log("❌ LaunchGame EXCEPTION:", error.message);
                     console.log("Error stack:", error.stack);
                     return error;
              }
       },
       // TCGaming Webhook - Simplified for TCGaming compatibility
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
              },
              Withdraw: async (req, res) => {
                     console.log("TCGaming Withdraw Callback - Full Request Body:", JSON.stringify(req.body, null, 2));

                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });
              },
              Deposit: async (req, res) => {
                     console.log("TCGaming Deposit Callback - Full Request Body:", JSON.stringify(req.body, null, 2));
                     
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });
              },
              Transfer: async (req, res) => {
                     console.log("TCGaming Transfer Callback - Full Request Body:", JSON.stringify(req.body, null, 2));
                     
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });
              },
              Rollback: async (req, res) => {
                     console.log("TCGaming Rollback Callback - Full Request Body:", JSON.stringify(req.body, null, 2));
                     
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });
              },
              Cancel: async (req, res) => {
                     console.log("TCGaming Cancel Callback - Full Request Body:", JSON.stringify(req.body, null, 2));
                     
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });
              },
              Pushbet: async (req, res) => {
                     console.log("TCGaming Pushbet Callback - Full Request Body:", JSON.stringify(req.body, null, 2));
                     
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });
              },
              Pushbetdata: async (req, res) => {
                     console.log("TCGaming Pushbetdata Callback - Full Request Body:", JSON.stringify(req.body, null, 2));
                     
                     return res.status(200).json({
                            code: SEAMLESS.RESPONSE.CODE.SERVER_ERROR,
                            message: "TCGaming doesn't support webhook callbacks. Use direct API calls instead.",
                            balance: 0,
                     });
              },
       },
};
