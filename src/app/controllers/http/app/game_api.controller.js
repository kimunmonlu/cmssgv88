const env = require("@Env");
const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const GameApiConstant = require("@Utils/contanst/game_api");
const GameApiValidator = require("@Validations/app/game_api.validate");
const GameApiService = require("@Services/game_api/game_api.service");
const OS_TIME = require("@Utils/time");
const RESP_DATA = require("@Utils/response");
const CODE_ENUM = require("@Utils/contanst/code");
const TEXT_ENUM = require("@Utils/contanst/text");

const axios = require("axios");
const https = require("https");
const dns = require("dns");

module.exports = {
       // Debug endpoint để kiểm tra database
       DebugGameData: async (req, res) => {
              try {
                     const { GameApiGameListModel } = require("@Models/game_api/config/game_config.model");
                     
                     const totalGames = await GameApiGameListModel.count();
                     const slotGames = await GameApiGameListModel.count({ where: { game_type: 'SLOT' } });
                     const sampleGames = await GameApiGameListModel.findAll({ limit: 5 });
                     const productTypes = await GameApiGameListModel.findAll({
                            attributes: ['product_type'],
                            group: ['product_type']
                     });
                     
                     return res.status(200).json({
                            total_games: totalGames,
                            slot_games: slotGames,
                            sample_games: sampleGames.map(g => ({
                                   game_code: g.game_code,
                                   game_name: g.game_name,
                                   game_type: g.game_type,
                                   product_type: g.product_type,
                                   status: g.status
                            })),
                            product_types: productTypes.map(p => p.product_type)
                     });
              } catch (error) {
                     console.log(error);
                     return res.status(500).json({ error: error.message });
              }
       },
       FetchIconGame: async (req, res) => {
              try {
                     let imageUrl = req.query.url;
                     if (!imageUrl)
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Missing url parameter",
                                          ),
                                   );

                     const cacheAction = {
                            key: `game_api:fetch_icon_game:${imageUrl}`,
                            // time: 60 * 60 // 1 hour
                            time: 60 * 60 * 24, // 1 day
                     };

                     const checkRedis = await REDIS.get(cacheAction.key);
                     if (checkRedis) {
                            const buffer = Buffer.from(checkRedis, "base64");
                            res.set("Content-Type", "image/png");
                            return res.send(buffer);
                     }

                     imageUrl = decodeURIComponent(imageUrl);

                     const agent = new https.Agent({
                            lookup: (hostname, options, callback) => {
                                   dns.lookup(hostname, { family: 4 }, callback); // ép dùng IPv4
                            },
                     });

                     const response = await axios.get(imageUrl, {
                            responseType: "arraybuffer",
                            httpsAgent: agent,
                     });

                     const base64Data = Buffer.from(response.data).toString("base64");
                     await REDIS.setex(cacheAction.key, cacheAction.time, base64Data);

                     res.set("Content-Type", "image/png");
                     res.send(response.data);
              } catch (error) {
                     // console.log(error);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       GameList: async (req, res) => {
              try {
                     console.log("=== GAMELIST REQUEST START ===");
                     console.log("📥 Original request:", JSON.stringify(req.query, null, 2));
                     
                     // Mapping product_type từ client format sang database format  
                     const productMapping = {
                         '112': '1022',  // SEX - client sends 112, database has 1022
                         // All existing product_types in database (keep as is)
                         '1002': '1002', '1004': '1004', '1006': '1006', '1007': '1007',
                         '1009': '1009', '1012': '1012', '1020': '1020', '1022': '1022',
                         '1046': '1046', '1052': '1052', '1064': '1064', '1065': '1065', 
                         '1079': '1079', '1085': '1085', '1091': '1091', '1097': '1097',
                         '1102': '1102', '1138': '1138', '1149': '1149', '1172': '1172',
                         '1184': '1184', '1185': '1185', '1203': '1203', '1240': '1240', '1241': '1241',
                         // Special mappings where client format differs from database
                         '1055': '1085'  // JDB -> client sends 1055, database has 1085
                     };
                     
                     // Temporarily disable mapping to test
                     console.log("📍 Original product_type:", req.query.product_type);
                     console.log("🔍 Available database product_types: 1002, 1004, 1006, 1007, 1009, 1012, 1020, 1022, 1046, 1052, 1064, 1065, 1079, 1085, 1091, 1097, 1102, 1138, 1149, 1172, 1184, 1185, 1203, 1240, 1241");
                     
                     // Enable mapping - client sends 112, database has 1022
                     if (req.query.product_type && productMapping[req.query.product_type]) {
                         const oldType = req.query.product_type;
                         req.query.product_type = productMapping[oldType];
                         console.log(`🔄 Mapped ${oldType} -> ${req.query.product_type}`);
                     } else if (req.query.product_type) {
                         console.log("⚠️ No mapping found for product_type:", req.query.product_type);
                         console.log("🔍 Available mappings:", Object.keys(productMapping));
                     }

                     console.log("📤 Final query params:", JSON.stringify(req.query, null, 2));
                     
                     const validator = GameApiValidator.GameList(req.query);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sortField = req.query.sort_field || "id";
                     const sort = req.query.sort?.toUpperCase() || "ASC";

                     const match = {};
                     
                     // Đơn giản hóa để tránh lỗi Sequelize
                     if (req.query.game_name) {
                            match.game_name = {
                                   [Op.like]: `%${req.query.game_name}%`
                            };
                     }
                     if (req.query.game_code) {
                            match.game_code = req.query.game_code;
                     }
                     if (req.query.product_type) {
                            match.product_type = req.query.product_type;
                     }
                  if (req.query.game_type) {
                          // Bản đồ quy đổi game_type
                          const typeMap = {
                            FISHING: 'FISH',
                            LOTTERY: 'LOTT',
                            SPORT_BOOK: 'SPORTS',
                            SLOT: 'RNG'
                          };

                      // Tách các loại (nếu có nhiều giá trị, ví dụ "FISHING,SLOT")
                      const gameTypes = req.query.game_type
                        .split(',')
                        .map(type => type.trim().toUpperCase()) // chuẩn hóa chữ hoa
                        .map(type => typeMap[type] || type);    // chuyển đổi theo mapping (nếu có)
                    
                      match.game_type = {
                        [Op.in]: gameTypes
                      };
                    }

                     
                     console.log("📋 Match criteria:", match);
                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };
                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     console.log("🔍 Calling GameApiService.GameList with:", {
                            page, limit, sort, match, attributes
                     });

                     // Service call - Đọc từ database
                     const data = await GameApiService.GameList(
                            req.user,
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            attributes
                     );

                     console.log("📊 GameList result:", {
                            total: data?.data?.total,
                            count: data?.data?.result?.length,
                            page: data?.data?.page
                     });

                     return res.status(200).json(data);
              } catch (error) {
                     console.log(error);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       GetFavoriteList: async (req, res) => {
              try {
                     const validator = GameApiValidator.GetFavoriteList(req.query);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     const data = await GameApiService.GetFavoriteList(req.user, req.query.product_type);
                     return res.status(200).json(data);
              } catch (error) {
                     console.log(error);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       AddToFavorite: async (req, res) => {
              try {
                     const validator = GameApiValidator.AddToFavorite(req.body);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );

                     const data = await GameApiService.AddToFavorite(req.user, req.body);
                     return res.status(200).json(data);
              } catch (error) {
                     console.log(error);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       RemoveFavorite: async (req, res) => {
              try {
                     const validator = GameApiValidator.RemoveFavorite(req.body);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     const data = await GameApiService.RemoveFavorite(req.user, req.body);
                     return res.status(200).json(data);
              } catch (error) {
                     console.log(error);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       LaunchGame: async (req, res) => {
              try {
                     console.log("LaunchGame request:", req.body);
                     
                     // LaunchGame: Client sends database format, no mapping needed for game lookup
                     console.log("📍 LaunchGame product_type:", req.body.product_type);
                     console.log("🎯 Using original product_type for game lookup (no mapping)");
                     
                     // Danh sách product types có trong database
                     const allowedProductTypes = [
                         '1002', '1004', '1006', '1007', '1009', '1012', '1020', '1022', '1046', '1052', '1064', '1065', 
                         '1079', '1085', '1091', '1097', '1102', '1138', '1149', '1172', '1184', '1185', 
                         '1203', '1240', '1241',
                         // TCGaming API format codes (for API calls, not database lookup)
                         '2', '4', '6', '7', '9', '16', '27', '39', '43', '47', '52', '55', '64', '65', '76', '79', 
                         '93', '98', '102', '104', '118', '138', '140', '141', '147', '157', '162', '172', '173', 
                         '174', '184', '185', '193', '202', '203', '240', '241', '420'
                     ];
                     
                     if (!allowedProductTypes.includes(req.body.product_type)) {
                         console.log(`❌ Product type ${req.body.product_type} not allowed for merchant`);
                         return res.status(200).json({
                             error_code: 1,
                             error_message: "Trò chơi này hiện tại không khả dụng. Vui lòng liên hệ admin để được hỗ trợ."
                         });
                     }
                     
                     const validator = GameApiValidator.LaunchGame(req.body);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );

                     const data = await GameApiService.LaunchGame(req.user, req.body);
                     return res.status(200).json(data);
              } catch (error) {
                     console.log(`LaunchGame: ${req.body.game_code} - ${error.message}`);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       // LaunchGame by ID - tương tự backend-tcg với auto transfer như backendauto
       LaunchGameByID: async (req, res) => {
              try {
                     const { id } = req.params;
                     const { code, platform } = req.query;

                     if (!id || !code) {
                         return res.status(200).json({ 
                             status: false, 
                             msg: "Error Missing Params!" 
                         });
                     }

                     // Auto transfer logic - kiểm tra số dư trong sảnh và luôn nạp từ ví chính
                     console.log(`🚀 LaunchGameByID started for user: ${req.user.username} (${req.user.uid})`);
                     console.log(`🎮 Game ID: ${id}, Code: ${code}, Platform: ${platform}`);
                     console.log(`💰 User main wallet balance: ${req.user.balance}`);
                     
                     try {
                         const GameTransferService = require("@Services/game_api/game_transfer.service");
                         
                         // Kiểm tra số dư trong sảnh game trước
                         console.log(`🔍 Checking game balance for product_type: ${id}`);
                         const gameBalanceResult = await GameTransferService.GetGameBalance(req.user, id);
                         console.log(`📊 Game balance result:`, JSON.stringify(gameBalanceResult, null, 2));
                         
                         if (req.user.balance > 0) {
                             console.log(`💸 Starting auto transfer: ${req.user.balance} from main wallet to game ${id}`);
                             
                             // Luôn nạp từ ví chính vào sảnh nếu có số dư
                             const fakeReq = {
                                 user: req.user,
                                 body: {
                                     amount: req.user.balance,
                                     type: id,
                                     transferType: 1 // chuyển từ ví chính vào sảnh
                                 }
                             };
                             
                             console.log(`📤 Calling WalletTransfer with params:`, JSON.stringify(fakeReq.body, null, 2));
                             
                             // Gọi chuyển quỹ, không trả về response cho client
                             const transferResult = await GameTransferService.WalletTransfer(req.user, fakeReq.body);
                             console.log(`📤 WalletTransfer result:`, JSON.stringify(transferResult, null, 2));
                             
                             if (gameBalanceResult.code === 200 && gameBalanceResult.data.balance === 0) {
                                 console.log(`✅ Auto transferred ${req.user.balance} from main wallet to empty game ${id}`);
                             } else {
                                 console.log(`✅ Auto transferred ${req.user.balance} from main wallet to game ${id} (existing balance: ${gameBalanceResult.data?.balance || 'unknown'})`);
                             }
                         } else {
                             console.log(`⚠️ User main wallet balance is 0 (${req.user.balance}), cannot auto transfer to game`);
                         }
                     } catch (transferError) {
                         console.log(`❌ Auto transfer error:`, {
                             error: transferError.message,
                             stack: transferError.stack,
                             user: req.user.username,
                             game_id: id
                         });
                         // Không dừng quá trình launch game nếu auto transfer thất bại
                     }

                     // Tạo request body từ params để sử dụng LaunchGame service
                     const requestBody = {
                         product_type: id,
                         game_code: code,
                         platform: platform || "html5-desktop"
                     };

                     const data = await GameApiService.LaunchGame(req.user, requestBody);
                     
                     if (data.code === 200) {
                         return res.status(200).json({
                             status: true,
                             data: {
                                 playUrl: data.data.url
                             },
                             msg: "success",
                             code: 200
                         });
                     } else {
                         return res.status(200).json({
                             status: false,
                             msg: data.message || "Khởi chạy trò chơi thất bại!",
                             code: 500
                         });
                     }
              } catch (error) {
                     console.log(`LaunchGameByID: ${req.params.id} - ${error.message}`);
                     return res.status(200).json({
                         status: false,
                         msg: error.message,
                         code: "err_exception"
                     });
              }
       },
       HostGame: async (req, res) => {
              try {
                     if (!req.body.data)
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Missing data parameter",
                                          ),
                                   );
                     const randomId = Math.random().toString(36).substring(2, 15);
                     await REDIS.setex(`game_api:host_game:${randomId}`, 60, {
                            html: req.body.data,
                     });
                     res.status(200).json({
                            error_code: 0,
                            url: `${env.SERVER_URL}/game-api/game-page?request_id=${randomId}`,
                            error_message: "Host game successfully",
                     });
              } catch (error) {
                     console.log(error);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       GamePage: async (req, res) => {
              try {
                     const data = await REDIS.get(`game_api:host_game:${req.query.request_id}`);
                     if (!data)
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Invalid request_id parameter",
                                          ),
                                   );

                     function decodeHtmlEntities(str) {
                            return str
                                   .replace(/&lt;/g, "<")
                                   .replace(/&gt;/g, ">")
                                   .replace(/&amp;/g, "&")
                                   .replace(/&quot;/g, '"')
                                   .replace(/&#039;/g, "'");
                     }

                     const html = decodeHtmlEntities(data.html);
                     res.set("Content-Type", "text/html");
                     res.send(html);

                     // res.send(data.html);
              } catch (error) {
                     console.log(error);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
};
