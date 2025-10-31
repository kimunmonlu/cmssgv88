const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { GameSicboDealerRoomModel } = require("@Models/game/sicbo/sicbo_dealer_room.model");
const { GameSicboOwnerRoomModel } = require("@Models/game/sicbo/sicbo_owner_room.model");
const { GameSicboPrivateRoomUserModel } = require("@Models/game/sicbo/sicbo_private_room_user.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameSicboContractorRegisterModel } = require("@Models/game/sicbo/sicbo_contractor_register.model");
const GameSicboUserService = require("@Services/game/sicbo/user.service");
const GameSicboContractorService = require("@Services/game/sicbo/contractor.service");
const { GameSicboBalanceFluctModel } = require("@Models/game/sicbo/sicbo_balance_fluct.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");
const GameLogProfitService = require("@Services/game/sicbo/log_profit.service");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const GameSicboConstants = require("@Utils/contanst/game/sicbo");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
const { GameSicboUserModel } = require("@Models/game/sicbo/sicbo_user.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");

const ActionLocker = require("@Utils/actionLocker");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { GameSicboRatioConfigModel } = require("@Models/game/sicbo/sicbo_ratio_config.model");
const { GameSicboContractorRoomModel } = require("@Models/game/sicbo/sicbo_contractor_room.model");
const GameSicboSessionService = require("@Services/game/sicbo/session.service");

const createRoom = require("../../../../games/sicbo/init.create_room");

module.exports = {
       CreateRoom: async function (
              roomType,
              roomCode,
              roomName,
              roomDesc,
              roomPassword,
              roomDealer,
              roomOwner,
              roomSettings,
       ) {
              if (!Object.values(GameSicboRoom.ROOM_TYPE_ENUM).includes(roomType))
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Loại phòng không hợp lệ!");
              if (!roomCode) return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Mã phòng không hợp lệ!");

              if (roomCode.length < 3 || roomCode.length > 20)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            "Mã phòng phải lớn hơn 3 ký tự và nhỏ hơn 20 ký tự!",
                     );

              if (!roomCode.match(/^[a-zA-Z0-9_]+$/))
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            "Mã phòng chỉ chấp nhận chữ số, chữ và ký tự _",
                     );

              const firstChar = roomCode.charAt(0);
              if (firstChar >= "0" && firstChar <= "9")
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Mã phòng không được bắt đầu bằng số!");

              const room = await GameSicboRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (room) return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Mã phòng đã tồn tại trong hệ thống!");

              roomName = !roomName ? `Phòng name ${roomCode}` : roomName;
              roomDesc = !roomDesc ? `Phòng mota ${roomCode}` : roomDesc;
              roomPassword = !roomPassword ? null : roomPassword;
              roomDealer = strToInt(roomDealer, true) ? strToInt(roomDealer, true) : null;

              if (!roomDealer) return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Dealer không được để trống!");

              const Dealer = await AppUserModel.findOne({
                     where: {
                            id: roomDealer,
                            account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                     },
                     attributes: ["id", "account_type", "name", "username", "balance", "nickname", "status"],
              });
              if (!Dealer) return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Dealer không tồn tại!");

              if (Dealer.status !== AppUserModel.STATUS_ENUM.ACTIVE)
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Tài khoản của Dealer đang bị khóa!");

              let Owner = null;
              if (roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     // roomOwner = strToInt(roomOwner, true) ? strToInt(roomOwner, true) : null;
                     // console.log(!roomOwner);
                     // if (!roomOwner) return RESP_DATA.ERROR(
                     //     CODE_ENUM.ERROR_SERVER.WRONG,
                     //     "Chủ phòng không được để trống!",
                     // );
                     const OwnerUser = await AppUserModel.findOne({
                            where: { username: roomOwner },
                            attributes: ["id", "account_type", "name", "username", "balance", "nickname", "status"],
                     });

                     if (!OwnerUser) return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Chủ phòng không tồn tại!");

                     if (OwnerUser.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER)
                            return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Chủ phòng không được là Dealer!");

                     if (OwnerUser.status !== AppUserModel.STATUS_ENUM.ACTIVE)
                            return RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_SERVER.WRONG,
                                   "Tài khoản của chủ phòng đang bị khóa!",
                            );

                     Owner = OwnerUser;
                     Owner.balance = 0; // ban đầu chủ phòng chưa được bơm tiền
              }

              roomSettings.dealer = {};
              roomSettings.owner = {};
              roomSettings.contractor = { info: null };

              roomSettings.dealer["info"] = Dealer;
              roomSettings.owner["info"] = Owner;

              console.log(`>>>> API: Phòng ${roomCode} đã được tạo.`);
              console.log({
                     roomType,
                     roomCode,
                     roomName,
                     roomDesc,
                     roomPassword,
                     roomDealer,
                     roomOwner,
                     roomSettings,
              });

              const createSicboRoom = await createRoom(
                     MAIN_SOCKET, // main socket
                     roomType, // room type
                     roomCode, // room code
                     roomName, // room name
                     roomDesc, // room description
                     roomPassword,
                     roomSettings,
              );

              if (createSicboRoom) {
                     let SICBO_GAME = GAMES.SICBO;
                     // SICBO_GAME.ROOMS[roomCode].startRoomExprireTime();

                     return RESP_DATA.SUCCESS("success", "Tạo phòng thành công!");
              } else {
                     return RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Lỗi tạo phòng!");
              }
       },
       GetListRoom: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const [total, data] = await Promise.all([
                     GameSicboRoom.count({ where: match, distinct }), // Count query
                     GameSicboRoom.scope(assocScopes).findAll({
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
                     data.map(async (room) => {
                            let room_data = {};
                            const GAME = GAMES["SICBO"];
                            const ROOMS = GAME.ROOMS;
                            const ROOM = ROOMS[room.room_code];

                            if (ROOM) {
                                   room_data = JSON.parse(UTIL.objectToJson(ROOM));
                                   room_data.playerCount = room_data?.players
                                          ? Object.keys(room_data.players).length
                                          : 0;

                                   if (ROOM.owner.info !== null) {
                                          const user = await AppUserModel.findOne({
                                                 where: {
                                                        id: ROOM.owner.info.id,
                                                 },
                                                 attributes: ["id", "username", "balance"],
                                          });
                                          if (user !== null) {
                                                 const currentBalance = await GameSicboUserService.GetUserRoomBalance(
                                                        ROOM,
                                                        ROOM.owner.info.id,
                                                 );
                                                 user.balance = currentBalance;
                                                 ROOM.owner.info = user;
                                                 room_data.owner.info = user;
                                          }
                                   }

                                   if (ROOM.contractor.info !== null) {
                                          const user = await AppUserModel.findOne({
                                                 where: {
                                                        id: ROOM.contractor.info.id,
                                                 },
                                                 attributes: ["id", "username", "balance"],
                                          });
                                          if (user !== null) {
                                                 const currentBalance = await GameSicboUserService.GetUserRoomBalance(
                                                        ROOM,
                                                        ROOM.contractor.info.id,
                                                 );
                                                 user.balance = currentBalance;
                                                 ROOM.contractor.info = user;
                                                 room_data.contractor.info = user;
                                          }
                                   }

                                   delete room_data.ws;
                                   delete room_data.taskCountTimeRoomExpire;
                                   delete room_data.taskNormalBetInterval;
                                   delete room_data.taskBigBetInterval;
                                   delete room_data.STATE_ENUM;
                                   delete room_data.dataDoor;
                                   delete room_data.LIST_BOT_NORMAL_BET;
                                   delete room_data.LIST_BOT_BIG_BET;
                                   delete room_data.listBet;
                                   delete room_data.listBetEquals;
                            }

                            return {
                                   ...room.toJSON(), // Chuyển item thành JSON object
                                   room_data,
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
       SetRoomPasswd: async function (action, roomCode, password) {
              const room = await GameSicboRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["SICBO"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];

              if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

              if (action == "update") {
                     room.room_password = password;
                     ROOM.roomPassword = password;
                     await room.save();
                     return RESP_DATA.SUCCESS(room);
              }

              if (action == "delete") {
                     room.room_password = null;
                     ROOM.roomPassword = null;
                     await room.save();
                     return RESP_DATA.SUCCESS(room);
              }
       },
       SetRoomDealer: async function (action, roomCode, dealerId) {
              const room = await GameSicboRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["SICBO"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];
              const GameUtils = GAME.UTIL;

              if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

              if (action == "update") {
                     const dealer = await AppUserModel.findOne({
                            where: {
                                   id: dealerId,
                                   account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                            },
                     });
                     if (!dealer) return RESP_DATA.ERROR(404, "Không tìm thấy dealer này!");

                     const checkDealerExistsRoom = GameUtils.findRoomByDealerId(dealer.id, ROOMS);
                     if (checkDealerExistsRoom && checkDealerExistsRoom !== roomCode)
                            return RESP_DATA.ERROR(500, "Dealer này đang ngồi trong phòng khác!");

                     let currentDealer = null;

                     if (ROOM.dealer.info !== null) {
                            if (dealer.id === ROOM.dealer.info.id)
                                   return RESP_DATA.ERROR(500, "Dealer mới phải khác dealer hiện tại trong phòng!");

                            // cập nhật lại số dư log cho dealer cũ

                            const [currentDealerProfitLog, currentDealerInfo] = await Promise.all([
                                   GameSicboDealerRoomModel.findOne({
                                          where: {
                                                 room_code: ROOM.roomCode,
                                                 session: ROOM.session,
                                                 dealer_uid: ROOM.dealer.info.id,
                                          },
                                          order: [["createdAt", "DESC"]],
                                   }),
                                   AppUserModel.findOne({
                                          where: {
                                                 id: ROOM.dealer.info.id,
                                                 account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                                          },
                                   }),
                            ]);

                            if (currentDealerProfitLog && currentDealerInfo) {
                                   currentDealerProfitLog.after_balance = currentDealerInfo.balance;
                                   await currentDealerProfitLog.save();
                                   currentDealer = currentDealerInfo;
                            }
                     }

                     const createDealerRoom = await GameSicboDealerRoomModel.create({
                            room_code: ROOM.roomCode,
                            session: ROOM.session,
                            dealer_uid: dealer.id,
                            dealer_username: dealer.username,
                            before_balance: dealer.balance,
                            after_balance: dealer.balance,
                     });

                     ROOM.dealer.info = dealer;
                     ROOM.listAllowJoin.push(ROOM.dealer.info.username); // thêm dealer vào danh sách người chơi được phép tham gia phòng

                     return RESP_DATA.SUCCESS({
                            room,
                            old_dealer: currentDealer,
                            new_dealer: dealer,
                     });
              }

              if (action == "delete") {
                     if (ROOM.dealer.info == null) return RESP_DATA.ERROR(404, "Không có Dealer nào trong phòng này.");
                     let currentDealer = null;
                     // cập nhật lại số dư log cho dealer cũ
                     const [currentDealerProfitLog, currentDealerInfo] = await Promise.all([
                            GameSicboDealerRoomModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          session: ROOM.session,
                                          dealer_uid: ROOM.dealer.info.id,
                                   },
                                   order: [["createdAt", "DESC"]],
                            }),
                            AppUserModel.findOne({
                                   where: {
                                          id: ROOM.dealer.info.id,
                                          account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                                   },
                            }),
                     ]);

                     if (currentDealerProfitLog && currentDealerInfo) {
                            currentDealerProfitLog.after_balance = currentDealerInfo.balance;
                            await currentDealerProfitLog.save();
                            currentDealer = currentDealerInfo;
                     }
                     ROOM.dealer.info = null;
                     if (ROOM.dealer.ws !== null) {
                            ROOM.dealer.ws.close();
                            ROOM.dealer.ws = null;
                     }

                     return RESP_DATA.SUCCESS({
                            room,
                            old_dealer: currentDealer,
                     });
              }
       },
       SetRoomOwner: async function (action, roomCode, ownerId) {
              const room = await GameSicboRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["SICBO"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];
              const GameUtils = GAME.UTIL;

              if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

              if (action == "update") {
                     if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC)
                            return RESP_DATA.ERROR(500, "Không thể thêm chủ phòng cho phòng chung.");

                     // kiểm tra đã hết phiên hay chưa (khi chưa bắt đầu trò chơi mới được phép thay owner)
                     if (ROOM.state !== ROOM.STATE_ENUM.FINISH)
                            return RESP_DATA.ERROR(500, "Phiên trò chơi chưa kết thúc.");

                     const owner = await AppUserModel.findOne({
                            where: { id: ownerId },
                     });
                     if (!owner) return RESP_DATA.ERROR(404, "Không tìm thấy người dùng này!");

                     const checkOwnerExitsRoom = GameUtils.findRoomByOwnerId(owner.id, ROOMS);
                     if (checkOwnerExitsRoom && checkOwnerExitsRoom !== roomCode)
                            return RESP_DATA.ERROR(500, "Dealer này đang ngồi trong phòng khác!");

                     let currentOwner = null;

                     if (ROOM.owner.info !== null) {
                            if (owner.id === ROOM.owner.info.id)
                                   return RESP_DATA.ERROR(500, "Nhà cái mới phải khác nhà cái hiện tại trong phòng!");

                            // cập nhật lại số dư log cho owner cũ

                            const [currentOwnerProfitLog, currentOwnerInfo] = await Promise.all([
                                   GameSicboOwnerRoomModel.findOne({
                                          where: {
                                                 room_code: ROOM.roomCode,
                                                 session: ROOM.session,
                                                 uid: ROOM.owner.info.id,
                                          },
                                          order: [["createdAt", "DESC"]],
                                   }),
                                   AppUserModel.findOne({
                                          where: {
                                                 id: ROOM.owner.info.id,
                                          },
                                          attributes: ["id", "username", "balance"],
                                   }),
                            ]);

                            if (currentOwnerProfitLog && currentOwnerInfo) {
                                   currentOwnerProfitLog.after_balance = currentOwnerInfo.balance;
                                   await currentOwnerProfitLog.save();
                                   currentOwner = currentOwnerInfo;
                            }
                     }

                     const createOwnerRoom = await GameSicboOwnerRoomModel.create({
                            room_code: ROOM.roomCode,
                            session: ROOM.session,
                            uid: owner.id,
                            username: owner.username,
                            before_balance: owner.balance,
                            after_balance: owner.balance,
                     });

                     ROOM.owner.info = owner;
                     if (ROOM.owner.ws !== null) {
                            // ROOM.owner.ws.close(); // ngắt kết nối chủ phòng
                            /***
                             * thông báo mất quyền chủ phòng cho chủ phòng cũ
                             * thực hiện di chuyển socket của chủ phòng cũ ra danh sách người chơi
                             * thông báo cho chủ phòng mới là được lên làm chủ phòng
                             * tìm và thực hiện di chuyển socket của chủ phòng mới trong danh sách người chơi vào socket chủ phòng
                             * move socket
                             */
                            // ROOM.owner.ws = null;
                     }

                     return RESP_DATA.SUCCESS({
                            room,
                            old_owner: currentOwner,
                            new_owner: owner,
                     });
              }

              if (action == "delete") {
                     let currentOwner = null;
                     if (ROOM.owner.info == null) return RESP_DATA.ERROR(404, "Không có ai là chủ phòng này.");

                     // kiểm tra đã hết phiên hay chưa (khi chưa bắt đầu trò chơi mới được phép thay owner)
                     if (ROOM.state !== ROOM.STATE_ENUM.FINISH)
                            return RESP_DATA.ERROR(500, "Phiên trò chơi chưa kết thúc.");

                     // cập nhật lại số dư log cho owner cũ
                     const [currentOwnerProfitLog, currentOwnerInfo] = await Promise.all([
                            GameSicboOwnerRoomModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          session: ROOM.session,
                                          uid: ROOM.owner.info.id,
                                   },
                                   order: [["createdAt", "DESC"]],
                            }),
                            AppUserModel.findOne({
                                   where: { id: ROOM.owner.info.id },
                            }),
                     ]);

                     if (currentOwnerProfitLog && currentOwnerInfo) {
                            currentOwnerProfitLog.after_balance = currentOwnerInfo.balance;
                            await currentOwnerProfitLog.save();
                            currentOwner = currentOwnerInfo;
                     }
                     ROOM.owner.info = null;
                     if (ROOM.owner.ws !== null) {
                            // ROOM.owner.ws.close(); // ngắt kết nối chủ phòng
                            // thực hiện di chuyển socket của chủ phòng ra danh sách người chơi và thông báo mất quyền chủ phòng
                            /***
                             * move socket
                             */
                            ROOM.owner.ws = null;
                     }

                     return RESP_DATA.SUCCESS({
                            room,
                            old_owner: currentOwner,
                     });
              }
       },
       SetRoomInfo: async function (data) {
              const room = await GameSicboRoom.findOne({
                     where: { room_code: data.room_code },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["SICBO"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];
              const GameUtils = GAME.UTIL;

              if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

              if (ROOM.state !== ROOM.STATE_ENUM.FINISH) return RESP_DATA.ERROR(500, "Phiên trò chơi chưa kết thúc.");

              ROOM["roomName"] = data["room_name"];
              ROOM["roomDesc"] = data["roomDesc"];
              ROOM["roomPassword"] = data["roomPassword"] == "" ? null : data["roomPassword"];
              ROOM["timeExpire"] = data["timeExpire"];
              ROOM["timeBet"] = data["timeBet"];
              ROOM["stream"] = data["stream"];
              ROOM["maxPlayers"] = data["maxPlayers"];
              ROOM["bot"] = data["bot"];
              ROOM["bet"] = data["bet"];
              ROOM["contractor_register_require"] = data["contractor_register_require"];
              ROOM["contractor_time_holding"] = data["contractor_time_holding"];
              ROOM["ratio"] = data["ratio"];

              room.room_name = ROOM["roomName"];
              room.room_description = ROOM["roomDesc"];
              room.room_password = ROOM["roomPassword"];
              await room.save();

              // send new info room to all players

              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   get_info_room: {
                                          stream: ROOM.stream,
                                          is_locked: ROOM.is_locked,
                                          is_expired: ROOM.is_expired,
                                          password_require: ROOM.roomPassword !== null ? true : false,
                                          room_code: ROOM.roomCode,
                                          room_type: ROOM.roomType,
                                          room_name: ROOM.roomName,
                                          room_description: ROOM.roomDesc,
                                          session: ROOM.session,
                                          time_remain: ROOM.currentTime,
                                          maxPlayers: ROOM.maxPlayers,
                                          dealer: ROOM.dealer.info !== null ? ROOM.dealer.info : null,
                                          owner: ROOM.owner.info !== null ? ROOM.owner.info : null,
                                          contractor: ROOM.contractor.info !== null ? ROOM.contractor.info : null,
                                          created_at: ROOM.created_at,
                                          expire_at: ROOM.expire_at,
                                          time_room_expire: ROOM.timeRoomExpire,
                                          player_count: ROOM.getPlayerIngameCount(),
                                          bet: ROOM.bet,
                                          ratio: ROOM.ratio,
                                   },
                                   room_code: ROOM.roomCode,
                            }),
                     ),
              );

              return RESP_DATA.SUCCESS(JSON.parse(UTIL.objectToJson(ROOM)));
       },
       SetRoomOwnerBalance: async function (admin, roomCode, balance) {
              const room = await GameSicboRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              if (room.room_type == GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC)
                     return RESP_DATA.ERROR(404, "Không thể thay đổi số dư chủ phòng cho phòng chung.");

              const GAME = GAMES["SICBO"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];
              const GameUtils = GAME.UTIL;

              if (!ROOM) return RESP_DATA.ERROR(500, "Phòng đã bị hủy bỏ trên máy chủ.");

              if (ROOM.state !== ROOM.STATE_ENUM.FINISH) return RESP_DATA.ERROR(500, "Phiên trò chơi chưa kết thúc.");

              if (ROOM.owner.info == null) return RESP_DATA.ERROR(404, "Phòng này đang không có chủ phòng!");

              const user = await AppUserModel.findOne({
                     where: { id: ROOM.owner.info.id },
              });
              if (!user) return RESP_DATA.ERROR(404, "Không tìm thấy người dùng này!");

              const sicboPrivateRoomUser = await GameSicboPrivateRoomUserModel.findOne({
                     where: {
                            room_code: ROOM.roomCode,
                            is_owner: GameSicboPrivateRoomUserModel.IS_OWNER.TRUE,
                     },
              });

              if (!sicboPrivateRoomUser) return RESP_DATA.ERROR(404, "Không tìm thấy người dùng này!");

              // nếu là lần đầu cập nhật số dư thì lưu lại số dư ban đầu
              if (sicboPrivateRoomUser.before_balance == 0 && sicboPrivateRoomUser.total_balance_provided == 0) {
                     sicboPrivateRoomUser.before_balance = balance;
              }
              const userBeforeBalance = sicboPrivateRoomUser.balance;
              sicboPrivateRoomUser.balance += balance;
              sicboPrivateRoomUser.total_balance_provided += balance;
              const userAfterBalance = sicboPrivateRoomUser.balance;
              await sicboPrivateRoomUser.save();

              user.balance = sicboPrivateRoomUser.balance;

              ROOM.owner.info = user;

              await GameSicboBalanceFluctModel.createBalaceFluct(
                     admin.id,
                     admin.username,
                     ROOM.roomCode,
                     ROOM.session,
                     user.id,
                     user.username,
                     GameSicboBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                     GameSicboBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_PUBLISHER_TRANSFER_TO_OWNER,
                     balance,
                     userBeforeBalance,
                     userAfterBalance,
                     `Cập nhật số dư chủ phòng bởi admin ${admin.username}.`,
              );

              if (ROOM.owner.info.id == ROOM.contractor.info.id) {
                     ROOM.contractor.info = ROOM.owner.info;
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          get_info_room: {
                                                 contractor: ROOM.contractor.info,
                                          },
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                     );
              }

              // push to client in room
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   get_info_room: {
                                          owner: ROOM.owner.info,
                                   },
                                   room_code: ROOM.roomCode,
                            }),
                     ),
              );
              // push balance to owner
              MAIN_SOCKET.UTIL.emitTo(
                     ROOM.owner.info.id,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.room_code, {
                                   user: {
                                          room_code: ROOM.roomCode,
                                          balance: user.balance,
                                   },
                                   room_code: ROOM.roomCode,
                            }),
                     ),
                     ROOM.players,
              );

              return RESP_DATA.SUCCESS(sicboPrivateRoomUser);
       },
       GetRoomUser: async function (roomCode) {
              const room = await GameSicboPrivateRoomUserModel.findAll({
                     where: { room_code: roomCode },
                     order: [
                            ["is_owner", "DESC"],
                            ["createdAt", "ASC"],
                     ],
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

              return RESP_DATA.SUCCESS(room);
       },
       ResetSession: async function (roomCode) {
              try {
                     const room = await GameSicboRoom.findOne({
                            where: { room_code: roomCode },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const [resultSession] = await sequelize.query(
                            `UPDATE game_sicbo_sessions
                SET is_session_end = true
                WHERE room_code = :roomCode`,
                            {
                                   replacements: { roomCode: room.room_code },
                                   type: sequelize.QueryTypes.UPDATE,
                            },
                     );

                     const [resultChat] = await sequelize.query(
                            `UPDATE game_sicbo_chat
                SET is_session_end = true
                WHERE room_code = :roomCode`,
                            {
                                   replacements: { roomCode: room.room_code },
                                   type: sequelize.QueryTypes.UPDATE,
                            },
                     );

                     return RESP_DATA.SUCCESS({
                            room_code: room.room_code,
                            updated_count: {
                                   session: resultSession,
                                   chat: resultChat,
                            },
                     });
              } catch (error) {
                     console.log(error);
                     return RESP_DATA.ERROR(500, error.message);
              }
       },
       SetRoomOpen: async function (roomCode) {
              try {
                     const room = await GameSicboRoom.findOne({
                            where: { room_code: roomCode },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["SICBO"];
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];

                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

                     if (!ROOM.is_ended) return RESP_DATA.ERROR(404, "Phòng này đang được mở!");

                     // Set room to open state
                     ROOM.is_locked = false;
                     ROOM.is_expired = false;
                     ROOM.is_ended = false;

                     room.is_locked = ROOM.is_locked;
                     room.is_expired = ROOM.is_expired;
                     room.is_ended = ROOM.is_ended;
                     await room.save();

                     return RESP_DATA.SUCCESS({
                            room_code: ROOM.roomCode,
                            is_locked: ROOM.is_locked,
                     });
              } catch (error) {
                     return RESP_DATA.ERROR(500, error.message);
              }
       },
       SetRoomClose: async function (roomCode) {
              try {
                     const room = await GameSicboRoom.findOne({
                            where: { room_code: roomCode },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["SICBO"];
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];
                     const GameUtils = GAME.UTIL;

                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

                     if (ROOM.is_ended) return RESP_DATA.ERROR(404, "Phòng này đã được đóng!");

                     if (ROOM.state !== ROOM.STATE_ENUM.FINISH)
                            return RESP_DATA.ERROR(404, "Phiên trò chơi chưa kết thúc.");

                     // Set room to open state
                     ROOM.is_locked = true;
                     ROOM.state = ROOM.STATE_ENUM.FINISH;
                     ROOM.is_ended = true;
                     ROOM.is_expired = true;

                     room.is_locked = ROOM.is_locked;
                     room.is_expired = ROOM.is_expired;
                     await room.save();

                     // set thời gian thầu vị kết thúc
                     if (ROOM.contractor.info !== null) {
                            const contractorBalance = await GameSicboUserService.GetUserRoomBalance(
                                   ROOM,
                                   ROOM.contractor.info.id,
                            );
                            await GameSicboContractorRegisterModel.update(
                                   {
                                          status: GameSicboContractorRegisterModel.STATUS_ENUM.REJECT,
                                          end_time: OS_TIME(),
                                          after_balance: contractorBalance,
                                   },
                                   {
                                          where: {
                                                 room_code: ROOM.roomCode,
                                                 status: GameSicboContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                          },
                                   },
                            );
                     }
                     // lưu thông tin các trường hợp đăng ký thầu vị còn lại mà chưa được làm thầu vị
                     GameSicboContractorRegisterModel.update(
                            {
                                   status: GameSicboContractorRegisterModel.STATUS_ENUM.REJECT,
                                   end_time: OS_TIME(),
                            },
                            {
                                   where: {
                                          room_code: ROOM.roomCode,
                                          status: GameSicboContractorRegisterModel.STATUS_ENUM.PENDING,
                                   },
                            },
                     );

                     if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            // Gửi bảo biểu tới chủ phòng
                            GameLogProfitService.sendOwnerTipDealerNotifyReport(ROOM, true);
                            // Gửi thông báo đăng ký thoát phòng tới chủ phòng
                            GameLogProfitService.sendOwnerPlayerLeaveRoomNotifyReport(ROOM, true);
                     }

                     // đuổi tất cả người chơi đã đăng ký thoát phòng ra khởi phòng sau một khoảng thời gian trả thưởng
                     setTimeout(async () => {
                            Object.values(ROOM.players).forEach((socketConn) => {
                                   if (socketConn && socketConn.readyState === 1) {
                                          socketConn.GAME_CODE = null;
                                          let currentRoom = socketConn.ROOM_CODE;
                                          socketConn.ROOM_CODE = null;

                                          GameUtils.removePlayer(ROOM, socketConn.UID);
                                          // gửi lệnh đuổi
                                          socketConn.red(
                                                 SOCKET_RESP_DATA(
                                                        SOCKET_EVENT.GAME,
                                                        GameUtils.RESP_DATA(currentRoom, {
                                                               leave: {
                                                                      leave: true,
                                                                      room: currentRoom,
                                                               },
                                                        }),
                                                 ),
                                          );
                                   }
                            });
                     }, 5000);

                     ROOM.listAllowJoin = [];
                     ROOM.listPrepLeaveRoom = [];

                     return RESP_DATA.SUCCESS({
                            room_code: ROOM.roomCode,
                            is_locked: ROOM.is_locked,
                     });
              } catch (error) {
                     return RESP_DATA.ERROR(500, error.message);
              }
       },
       GetListContractorRegister: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              // hook thêm điều kiện lọc
              // match.end_holding_time = {
              //     [Op.ne]: null // không lấy các bản ghi có end_holding_time là null, tức là đã trải qua thầu vị
              // };

              match.start_time = {
                     [Op.ne]: null, // không lấy các bản ghi có start_time là null, tức là đã trải qua thầu vị
              };
              // match.end_time = {
              //     [Op.ne]: null // không lấy các bản ghi có end_time là null, tức là đã trải qua thầu vị
              // };

              const [total, data] = await Promise.all([
                     GameSicboContractorRegisterModel.count({
                            where: match,
                            distinct,
                     }), // Count query
                     GameSicboContractorRegisterModel.scope(assocScopes).findAll({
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

              const dataMock = await Promise.all(
                     data.map(async (item) => {
                            const listBet = await GameSicboContractorBetOrderModel.findAll({
                                   where: {
                                          room_code: item.room_code,
                                          contractor_uid: item.uid,
                                          createdAt: {
                                                 [Op.between]: [item.start_time, item.end_time],
                                          },
                                   },
                            });
                            const totalBet = listBet.reduce((acc, bet) => acc + bet.total_bet, 0);
                            const totalWin = listBet.reduce((acc, bet) => acc + bet.total_win, 0);
                            const totalLose = listBet.reduce((acc, bet) => acc + bet.total_lose, 0);
                            const totalFee = listBet.reduce((acc, bet) => acc + bet.total_fee, 0);

                            return {
                                   ...item.toJSON(),
                                   profit: {
                                          total_bet: totalBet,
                                          total_win: totalWin,
                                          total_lose: totalLose,
                                          total_fee: totalFee,
                                   },
                            };
                     }),
              );

              return RESP_DATA.SUCCESS({
                     result: dataMock,
                     page,
                     limit,
                     total,
              });
       },
       CancelSession: async function (admin, roomCode) {
              const room = await GameSicboRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

              const GAME = GAMES["SICBO"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];
              const GameUtils = GAME.UTIL;
              if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

              if (ROOM.is_ended) return RESP_DATA.ERROR(404, "Phiên trò chơi đã kết thúc.");

              if (ROOM.state == ROOM.STATE_ENUM.FINISH) return RESP_DATA.ERROR(404, "Phiên trò chơi đã kết thúc.");

              if (ROOM.is_locked) return RESP_DATA.ERROR(404, "Phiên trò chơi đã bị khóa.");

              if (ROOM.is_expired) return RESP_DATA.ERROR(404, "Phiên trò chơi đã hết hạn.");

              if (ROOM.state == ROOM.STATE_ENUM.WAIT_RESULT) {
                     // clear interval
                     clearInterval(ROOM.taskBetInterval);

                     const listBet = await GameSicboBetOrderModel.findAll({
                            where: {
                                   room_code: ROOM.roomCode,
                                   session: ROOM.session,
                            },
                     });

                     const list_refund = {};

                     for (const bet of listBet) {
                            if (!list_refund[bet.uid]) list_refund[bet.uid] = 0;
                            if (bet[bet.bet_door] > 0) list_refund[bet.uid] += bet[bet.bet_door];
                     }


                     if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            // hoàn tiền cược cho người chơi
                            const updatePromises = Object.keys(list_refund).map(async (uid) => {
                                   if (list_refund[uid] > 0) {
                                          const user = await GameSicboUserModel.findOne({ where: { uid } });
                                          if (user) {
                                                 let userBeforeBalance = user.balance;
                                                 user.balance += list_refund[uid];
                                                 let userAfterBalance = user.balance;

                                                 await GameSicboBalanceFluctModel.createBalaceFluct(
                                                        admin.id,
                                                        admin.username,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        user.uid,
                                                        user.username,
                                                        GameSicboBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        GameSicboBalanceFluctModel.TRANSACTION_TYPE_ENUM.ADMIN_CANCEL_SESSION,
                                                        list_refund[uid],
                                                        userBeforeBalance,
                                                        userAfterBalance,
                                                        `Hoàn cược ${UTIL.numberWithCommas(list_refund[uid])} phòng ${ROOM.roomCode} phiên #${ROOM.session}.`,
                                                 );

                                                 return user.save();
                                          }

                                   }
                            });
                            await Promise.all(updatePromises);
                     }
                     if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) {
                            // hoàn tiền cược cho người chơi
                            const updatePromises = Object.keys(list_refund).map(async (uid) => {
                                   if (list_refund[uid] > 0) {
                                          const user = await AppUserModel.findOne({ where: { id: uid } });
                                          if (user) {
                                                 let userBeforeBalance = user.balance;
                                                 user.balance += list_refund[uid];
                                                 let userAfterBalance = user.balance;

                                                 await AppUserBalanceFluctModel.createBalaceFluct(
                                                        admin.id,
                                                        admin.username,
                                                        user.id,
                                                        user.username,
                                                        AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.ADMIN_CANCEL_SESSION,
                                                        AppUserBalanceFluctModel.GAME_NAME.SICBO,
                                                        AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        list_refund[uid],
                                                        userBeforeBalance,
                                                        userAfterBalance,
                                                        `Hoàn cược ${UTIL.numberWithCommas(list_refund[uid])} phòng ${ROOM.roomCode} phiên #${ROOM.session}.`,
                                                 );

                                                 return user.save();
                                          }
                                   }
                            });
                            await Promise.all(updatePromises);
                     }

                     // gửi thông báo hoàn tiền cược cho người chơi
                     const updatePromises = Object.keys(list_refund).map(async (uid) => {
                            const user = await AppUserModel.findOne({ where: { id: uid } });
                            if (user) {
                                   // send inbox
                                   let inbox = await AppUserInboxModel.create({
                                          type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
                                          from_username: "Hệ thống",
                                          to_uid: uid,
                                          to_username: user.username,
                                          title: `Hoàn cược Tài Xỉu`,
                                          content: `Hệ thống đã hoàn trả tiền cược cho bạn\n${UTIL.numberWithCommas(list_refund[uid])} trong trò chơi Tài Xỉu,\nphòng ${ROOM.roomCode} phiên #${ROOM.session}.`,
                                   });
                                   return inbox.save();
                            }
                     });
                     await Promise.all(updatePromises);


                     ROOM.state = ROOM.STATE_ENUM.FINISH;
                     ROOM.currentTime = 0;
                     ROOM.session += 1;

                     // Reset các biến cược
                     ROOM.listBet = [];
                     ROOM.listBetShow = [];
                     ROOM.listBetEquals = {
                            big: [],
                            small: [],
                            sum_4: [],
                            sum_5: [],
                            sum_6: [],
                            sum_7: [],
                            sum_8: [],
                            sum_9: [],
                            sum_10: [],
                            sum_11: [],
                            sum_12: [],
                            sum_13: [],
                            sum_14: [],
                            sum_15: [],
                            sum_16: [],
                            sum_17: [],
                            triple_any: [],
                            triple_1: [],
                            triple_2: [],
                            triple_3: [],
                            triple_4: [],
                            triple_5: [],
                            triple_6: [],
                            double_1: [],
                            double_2: [],
                            double_3: [],
                            double_4: [],
                            double_5: [],
                            double_6: [],
                            single_1: [],
                            single_2: [],
                            single_3: [],
                            single_4: [],
                            single_5: [],
                            single_6: [],
                            pair_1_2: [],
                            pair_1_3: [],
                            pair_1_4: [],
                            pair_1_5: [],
                            pair_1_6: [],
                            pair_2_3: [],
                            pair_2_4: [],
                            pair_2_5: [],
                            pair_2_6: [],
                            pair_3_4: [],
                            pair_3_5: [],
                            pair_3_6: [],
                            pair_4_5: [],
                            pair_4_6: [],
                            pair_5_6: []
                     }; // reset danh sách các bản ghi cần xử lý

                     // Reset biến tiền cược các cửa
                     ROOM.betDoorAmount = {
                            big: 0,
                            small: 0,
                            sum_4: 0,
                            sum_5: 0,
                            sum_6: 0,
                            sum_7: 0,
                            sum_8: 0,
                            sum_9: 0,
                            sum_10: 0,
                            sum_11: 0,
                            sum_12: 0,
                            sum_13: 0,
                            sum_14: 0,
                            sum_15: 0,
                            sum_16: 0,
                            sum_17: 0,
                            triple_any: 0,
                            triple_1: 0,
                            triple_2: 0,
                            triple_3: 0,
                            triple_4: 0,
                            triple_5: 0,
                            triple_6: 0,
                            double_1: 0,
                            double_2: 0,
                            double_3: 0,
                            double_4: 0,
                            double_5: 0,
                            double_6: 0,
                            single_1: 0,
                            single_2: 0,
                            single_3: 0,
                            single_4: 0,
                            single_5: 0,
                            single_6: 0,
                            pair_1_2: 0,
                            pair_1_3: 0,
                            pair_1_4: 0,
                            pair_1_5: 0,
                            pair_1_6: 0,
                            pair_2_3: 0,
                            pair_2_4: 0,
                            pair_2_5: 0,
                            pair_2_6: 0,
                            pair_3_4: 0,
                            pair_3_5: 0,
                            pair_3_6: 0,
                            pair_4_5: 0,
                            pair_4_6: 0,
                            pair_5_6: 0
                     }

                     // Reset biến số người cược các cửa
                     ROOM.betPlayerCount = {
                            big: 0,
                            small: 0,
                            sum_4: 0,
                            sum_5: 0,
                            sum_6: 0,
                            sum_7: 0,
                            sum_8: 0,
                            sum_9: 0,
                            sum_10: 0,
                            sum_11: 0,
                            sum_12: 0,
                            sum_13: 0,
                            sum_14: 0,
                            sum_15: 0,
                            sum_16: 0,
                            sum_17: 0,
                            triple_any: 0,
                            triple_1: 0,
                            triple_2: 0,
                            triple_3: 0,
                            triple_4: 0,
                            triple_5: 0,
                            triple_6: 0,
                            double_1: 0,
                            double_2: 0,
                            double_3: 0,
                            double_4: 0,
                            double_5: 0,
                            double_6: 0,
                            single_1: 0,
                            single_2: 0,
                            single_3: 0,
                            single_4: 0,
                            single_5: 0,
                            single_6: 0,
                            pair_1_2: 0,
                            pair_1_3: 0,
                            pair_1_4: 0,
                            pair_1_5: 0,
                            pair_1_6: 0,
                            pair_2_3: 0,
                            pair_2_4: 0,
                            pair_2_5: 0,
                            pair_2_6: 0,
                            pair_3_4: 0,
                            pair_3_5: 0,
                            pair_3_6: 0,
                            pair_4_5: 0,
                            pair_4_6: 0,
                            pair_5_6: 0
                     };

                     // Reset biến dữ liệu cửa
                     ROOM.dataDoor = {
                            big: 0,
                            small: 0,
                            sum_4: 0,
                            sum_5: 0,
                            sum_6: 0,
                            sum_7: 0,
                            sum_8: 0,
                            sum_9: 0,
                            sum_10: 0,
                            sum_11: 0,
                            sum_12: 0,
                            sum_13: 0,
                            sum_14: 0,
                            sum_15: 0,
                            sum_16: 0,
                            sum_17: 0,
                            triple_any: 0,
                            triple_1: 0,
                            triple_2: 0,
                            triple_3: 0,
                            triple_4: 0,
                            triple_5: 0,
                            triple_6: 0,
                            double_1: 0,
                            double_2: 0,
                            double_3: 0,
                            double_4: 0,
                            double_5: 0,
                            double_6: 0,
                            single_1: 0,
                            single_2: 0,
                            single_3: 0,
                            single_4: 0,
                            single_5: 0,
                            single_6: 0,
                            pair_1_2: 0,
                            pair_1_3: 0,
                            pair_1_4: 0,
                            pair_1_5: 0,
                            pair_1_6: 0,
                            pair_2_3: 0,
                            pair_2_4: 0,
                            pair_2_5: 0,
                            pair_2_6: 0,
                            pair_3_4: 0,
                            pair_3_5: 0,
                            pair_3_6: 0,
                            pair_4_5: 0,
                            pair_4_6: 0,
                            pair_5_6: 0
                     };


                     // gửi lệnh bắt đầu tới tất cả người trong phòng
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          state: ROOM.state,
                                          session: ROOM.session,
                                          // new_game: true,
                                          call_update: true,
                                   }),
                            ),
                     );

                     // gửi lệnh hiển thị bảng show kết quả máy chọn phím cho dealer đang xem
                     Object.values(ROOM.players).forEach((socket) => {
                            if (
                                   socket &&
                                   socket.readyState === 1 &&
                                   typeof socket.red === "function" &&
                                   socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER
                            ) {
                                   socket.red(
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        state: ROOM.state,
                                                        dealer: { show_confirm_result: false },
                                                 }),
                                          ),
                                   );
                            }
                     });

                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "sicbo",
                                   notify_data: {
                                          type: "info",
                                          message: "Phiên trò chơi đã được hủy bỏ!",
                                   },
                            }),
                     );


                     // clean bet data
                     await GameSicboBetOrderModel.destroy({
                            where: {
                                   room_code: ROOM.roomCode,
                                   session: ROOM.session,
                            },
                     });
              await GameSicboSessionModel.update(
                     { is_cancelled: true },
                     {
                     where: { room_code: ROOM.roomCode, session: ROOM.session-1 },
                     }
                     );

                     return RESP_DATA.SUCCESS({
                            room_code: ROOM.roomCode,
                            is_locked: ROOM.is_locked,
                     });
              }

             if(ROOM.state == ROOM.STATE_ENUM.STOP_BET || ROOM.state ==  ROOM.STATE_ENUM.START_BET ||ROOM.state == ROOM.STATE_ENUM.STOP_BET || ROOM.state == ROOM.STATE_ENUM.REFURN_BET) {
                     const listBetImport = [...ROOM.listBet].sort((a,b)=> a.time - b.time);
              if(listBetImport.length > 0) {
                       const updatePromises = listBetImport.map(async (e) => {
                                   if (e.amount > 0) {
                                          const user = await AppUserModel.findOne({ where: { id: e.id } });
                                          if (user) {
                                                 let userBeforeBalance = user.balance;
                                                 user.balance += e.amount;
                                                 let userAfterBalance = user.balance;

                                                 await AppUserBalanceFluctModel.createBalaceFluct(
                                                        admin.id,
                                                        admin.username,
                                                        user.id,
                                                        user.username,
                                                        AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.ADMIN_CANCEL_SESSION,
                                                        AppUserBalanceFluctModel.GAME_NAME.SICBO,
                                                        AppUserBalanceFluctModel.GAME_TYPE.PUBLIC,
                                                        ROOM.roomCode,
                                                        ROOM.session,
                                                        e.id,
                                                        userBeforeBalance,
                                                        userAfterBalance,
                                                        `Hoàn cược ${UTIL.numberWithCommas(e.id)} phòng ${ROOM.roomCode} phiên #${ROOM.session}.`,
                                                 );

                                                 return user.save();
                                          }
                                   }
                            });
                            await Promise.all(updatePromises);
              }
              await this.helpCancelSession(ROOM,GameUtils,MAIN_SOCKET);
             const data= await GameSicboSessionModel.create({
              is_cancelled:true,
              room_code: ROOM.roomCode,
              result: [0,0,0],
              result_text: GameSicboSessionModel.RESULT_TEXT_ENUM.SMALL,
              session: ROOM.session-1,
              completed: GameSicboSessionModel.COMPLETED_ENUM.FALSE});
              console.log(data,"kkkkkkkkkkkkkkkkkkk")
              return RESP_DATA.SUCCESS({
                            room_code: ROOM.roomCode,
                            is_locked: ROOM.is_locked,
              });
              }
              else {
                     return RESP_DATA.ERROR(500, "Chưa thể hủy cược bây giờ.");
              }
       },

       ManagerSession: {
              StartSession: async function (admin, body) {
                     const { room_code } = body;
                     const room = await GameSicboRoom.findOne({
                            where: { room_code: room_code },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
                     const GAME = GAMES["SICBO"];
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];
                     const GameUtils = GAME.UTIL;

                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

                     let ALLOW_STATE = [
                            ROOM.STATE_ENUM.FINISH,
                            ROOM.STATE_ENUM.STOP_BET,
                            // ROOM.STATE_ENUM.STOP_BET_BIG
                     ];

                     const lockAction = {
                            key: `sicbo:cms:start_game:${ROOM.roomCode}`,
                            time: 3000, // ms
                     };

                     let response = {};

                     const actionHandle = await ActionLocker.lockAndRun(
                            lockAction.key,
                            async () => {
                                   if (!!ROOM.is_ended) return response = RESP_DATA.ERROR(404, "Phòng đã kết thúc!");

                                   if (!ALLOW_STATE.includes(ROOM.state)) return response = RESP_DATA.ERROR(404, "Chưa đến lúc bắt đầu game!");

                                   if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                                          if (ROOM.owner.info == null) return response = RESP_DATA.ERROR(404, "Không có chủ phòng, không thể bắt đầu!");
                                   }

                                   if (ROOM.state == ROOM.STATE_ENUM.FINISH) {
                                          // gắn lại phiên = phiên cũ + 1
                                          const sessionId = await GameSicboSessionService.getNextSessionId(ROOM);
                                          ROOM.session = sessionId;

                                          await DATABASE_UTIL.withTransaction(async (transaction) => {
                                                 const randResult = [
                                                        UTIL.getRandomInt(1, 6),
                                                        UTIL.getRandomInt(1, 6),
                                                        UTIL.getRandomInt(1, 6),
                                                 ];
                                                 // tạo phiên hiện tại
                                                 const createSession = await GameSicboSessionModel.create(
                                                        {
                                                               room_code: ROOM.roomCode,
                                                               session: ROOM.session,
                                                               result: randResult,
                                                               result_text: GameUtils.getWinningDoorsBoolean(randResult) ? GameSicboSessionModel.RESULT_TEXT_ENUM.BIG : GameSicboSessionModel.RESULT_TEXT_ENUM.SMALL,
                                                               completed: GameSicboSessionModel.COMPLETED_ENUM.FALSE,
                                                        },
                                                        {
                                                               transaction,
                                                        },
                                                 );
                                                 const createRatioConfig = await GameSicboRatioConfigModel.create(
                                                        {
                                                               room_code: ROOM.roomCode,
                                                               session: ROOM.session,
                                                               ...ROOM.ratio,
                                                        },
                                                        {
                                                               transaction,
                                                        },
                                                 );

                                                 // bắt buộc phải có thông tin dealer đang trong phòng
                                                 if (ROOM.dealer.info !== null) {
                                                        const createDealerRoom = await GameSicboDealerRoomModel.create(
                                                               {
                                                                      room_code: ROOM.roomCode,
                                                                      session: ROOM.session,
                                                                      dealer_uid: ROOM.dealer.info.id,
                                                                      dealer_username: ROOM.dealer.info.username,
                                                                      before_balance: ROOM.dealer.info.balance,
                                                                      after_balance: ROOM.dealer.info.balance,
                                                               },
                                                               {
                                                                      transaction,
                                                               },
                                                        );
                                                 }

                                                 // nếu có thông tin người chơi làm cái trong phòng
                                                 if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                                                        if (ROOM.owner.info !== null) {
                                                               const createOwnerRoom = await GameSicboOwnerRoomModel.create(
                                                                      {
                                                                             room_code: ROOM.roomCode,
                                                                             session: ROOM.session,
                                                                             uid: ROOM.owner.info.id,
                                                                             username: ROOM.owner.info.username,
                                                                             before_balance: ROOM.owner.info.balance,
                                                                             after_balance: ROOM.owner.info.balance,
                                                                      },
                                                                      {
                                                                             transaction,
                                                                      },
                                                               );
                                                        }
                                                 }
                                          }, `Sicbo: Cms Start Session Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

                                          // reject người thầu vị cũ nếu đang active nhưng hết thời gian giữ thầu vị
                                          GameSicboContractorService.setRejectContractorByTimeHolding(ROOM);

                                          // chỉ định người thầu vị cho phiên chơi
                                          const setUserContractor = await GameSicboContractorService.setNextContractor(ROOM);

                                          MAIN_SOCKET.UTIL.broadcast(
                                                 ROOM.players,
                                                 SOCKET_RESP_DATA(
                                                        SOCKET_EVENT.GAME,
                                                        GameUtils.RESP_DATA(ROOM.roomCode, {
                                                               get_info_room: {
                                                                      contractor:
                                                                             setUserContractor !== null ? setUserContractor : null,
                                                               },
                                                               room_code: ROOM.roomCode,
                                                        }),
                                                 ),
                                          );
                                          ROOM.contractor.info = setUserContractor;

                                          // set thời gian thời gian kết thúc giữ thầu vị nếu vẫn đủ điều kiện
                                          GameSicboContractorService.setTimeHoldingContractor(ROOM, setUserContractor);

                                          // set balance đầu phiên cho người thầu vị và chủ phòng
                                          GameSicboUserService.setStartBalance(ROOM);

                                          // khởi tạo dữ liệu mặc định
                                          await ROOM.initDefaultData();
                                          // chạy bộ đếm giây
                                          ROOM.startTaskBet();
                                   }

                                   return response = RESP_DATA.SUCCESS({
                                          room_code: ROOM.roomCode
                                   });

                            },
                            lockAction.time,
                     ); // Lock 300ms

                     if (!actionHandle) return response = RESP_DATA.ERROR(404, "Phát hiện SPAM phím!");

                     return response;
              },
              StopSession: async function (admin, body) {
                     const { room_code } = body;
                     const room = await GameSicboRoom.findOne({
                            where: { room_code: room_code },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["SICBO"];
                     const GameUtils = GAME.UTIL;
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];
                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");
                     const lockAction = {
                            key: `sicbo:cms:set_stop_session_game:${ROOM.roomCode}`,
                            time: 3000, // ms
                     };

                     let response = {};

                     const actionHandle = await ActionLocker.lockAndRun(
                            lockAction.key,
                            async () => {
                                   if (!!ROOM.is_ended) return response = RESP_DATA.ERROR(404, "Phòng đã kết thúc!");

                                   //=== bắt hệ thống nhảy thẳng đến thời gian trả kết quả ==/

                                   // nếu đang chạy bộ giây thứ nhất
                                   if (ROOM.state == ROOM.STATE_ENUM.START_BET && ROOM.state != ROOM.STATE_ENUM.REFURN_BET) {
                                          // hủy đếm
                                          clearInterval(ROOM.taskBetInterval);
                                          // set lại giây hiện tại về 0
                                          ROOM.currentTime = 0;

                                          // cân bằng tiền cửa thường
                                          ROOM.state = ROOM.STATE_ENUM.REFURN_BET;
                                          await ROOM.equalsBet();

                                          // gửi lệnh đã cân cửa
                                          MAIN_SOCKET.UTIL.broadcast(
                                                 ROOM.players,
                                                 SOCKET_RESP_DATA(
                                                        SOCKET_EVENT.GAME,
                                                        GameUtils.RESP_DATA(ROOM.roomCode, {
                                                               time_remain: ROOM.currentTime,
                                                               bet_data: {
                                                                      bet_door_amount: ROOM.betDoorAmount,
                                                                      bet_door_player: ROOM.betPlayerCount,
                                                               },
                                                               call_update: true,
                                                        }),
                                                 ),
                                          );
                                          MAIN_SOCKET.UTIL.broadcast(
                                                 ROOM.admins,
                                                 SOCKET_RESP_DATA(
                                                        SOCKET_EVENT.GAME,
                                                        GameUtils.RESP_DATA(ROOM.roomCode, {
                                                               state: ROOM.state,
                                                               time_remain: ROOM.currentTime,
                                                               bet_data: {
                                                                      bet_door_amount: ROOM.betDoorAmount,
                                                                      bet_door_player: ROOM.betPlayerCount,
                                                               },
                                                        }),
                                                 ),
                                          );

                                          ROOM.state = ROOM.STATE_ENUM.STOP_BET;
                                   }

                                   // dừng cược
                                   await ROOM.stopBet();

                                   // GỬI LỆNH THỜI GIAN

                                   // gửi lệnh thời gian
                                   MAIN_SOCKET.UTIL.broadcast(
                                          ROOM.players,
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        time_remain: ROOM.currentTime,
                                                        bet_data: {
                                                               bet_door_amount: ROOM.betDoorAmount,
                                                               bet_door_player: ROOM.betPlayerCount,
                                                        },
                                                 }),
                                          ),
                                   );
                                   MAIN_SOCKET.UTIL.broadcast(
                                          ROOM.admins,
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        time_remain: ROOM.currentTime,
                                                        bet_data: {
                                                               bet_door_amount: ROOM.betDoorAmount,
                                                               bet_door_player: ROOM.betPlayerCount,
                                                               bet_real: ROOM.listBetShow,
                                                        },
                                                 }),
                                          ),
                                   );


                                   if (ROOM.state !== ROOM.STATE_ENUM.WAIT_RESULT) return response = RESP_DATA.ERROR(404, "Chưa đến lúc trả kết quả!");

                                   return response = RESP_DATA.SUCCESS({
                                          room_code: room_code,
                                          // result: result
                                   });

                            },
                            lockAction.time,
                     ); // Lock 300ms

                     if (!actionHandle) return response = RESP_DATA.ERROR(404, "Phát hiện SPAM phím!");

                     return response;

              },
              SetEndsEarlySession: async function (admin, body) {
                     const { room_code, result } = body;
                     const room = await GameSicboRoom.findOne({
                            where: { room_code: room_code },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["SICBO"];
                     const GameUtils = GAME.UTIL;
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];

                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

                     const lockAction = {
                            key: `sicbo:cms:set_end_session_game:${ROOM.roomCode}`,
                            time: 3000, // ms
                     };

                     let response = {};

                     const actionHandle = await ActionLocker.lockAndRun(
                            lockAction.key,
                            async () => {
                                   if (!!ROOM.is_ended) return response = RESP_DATA.ERROR(404, "Phòng đã kết thúc!");

                                   if (ROOM.state !== ROOM.STATE_ENUM.WAIT_RESULT) return response = RESP_DATA.ERROR(404, "Chưa đến lúc trả kết quả!");

                                   let sessionUpdate = null;

                                   // response =
                                   await DATABASE_UTIL.withTransaction(async (transaction) => {
                                          const completed = ROOM.is_started ? GameSicboSessionModel.COMPLETED_ENUM.FALSE : GameSicboSessionModel.COMPLETED_ENUM.TRUE;

                                          const session = await GameSicboSessionModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        session: ROOM.session,
                                                        // completed: completed,
                                                 },
                                                 lock: transaction.LOCK.UPDATE,
                                                 transaction,
                                          });

                                          if (session) {
                                                 session.result = result;
                                                 session.result_text = GameUtils.getWinningDoorsBoolean(result)
                                                        ? GameSicboSessionModel.RESULT_TEXT_ENUM.BIG
                                                        : GameSicboSessionModel.RESULT_TEXT_ENUM.SMALL;
                                                 session.completed = GameSicboSessionModel.COMPLETED_ENUM.TRUE;

                                                 await session.save({ transaction });
                                                 sessionUpdate = session;
                                          }
                                          return true;
                                   }, `Sicbo: Cms Set End Game Save Result Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

                                   // console.log(sessionUpdate);

                                   if (sessionUpdate) {
                                          // clear logs cache
                                          const cacheLogsUser = `sicbo:user:get_logs:${ROOM.roomCode}`;
                                          const cacheLogsCms = `sicbo:cms:get_logs:${ROOM.roomCode}`;
                                          const cacheLogsDealer = `sicbo:dealer:get_logs:${ROOM.roomCode}`;
                                          REDIS.delete(cacheLogsUser);
                                          REDIS.delete(cacheLogsCms);
                                          REDIS.delete(cacheLogsDealer);

                                          // save logs result session
                                          ROOM.listResultSession.push(GameUtils.getWinningDoorsBoolean(sessionUpdate.result));

                                          // Clear result_set để chuẩn bị cho ván mới
                                          ROOM.result_set = [];

                                          // send finish game
                                          await ROOM.finishGame(sessionUpdate, result);
                                   } else {
                                          return response = RESP_DATA.ERROR(404, "Lỗi: Lưu kết quả thất bại!");
                                   }

                                   return response = RESP_DATA.SUCCESS({
                                          room_code: room_code,
                                          result: result
                                   });

                            },
                            lockAction.time,
                     ); // Lock 300ms

                     if (!actionHandle) return response = RESP_DATA.ERROR(404, "Phát hiện SPAM phím!");

                     return response;
              }
       },
        helpCancelSession: async function (ROOM, GameUtils,MAIN_SOCKET) {
              ROOM.state = ROOM.STATE_ENUM.FINISH;
              ROOM.currentTime = 0;
              ROOM.session += 1;

                     // Reset các biến cược
              ROOM.listBet = [];
              ROOM.listBetShow = [];
              ROOM.listBetEquals = {
                            big: [],
                            small: [],
                            sum_4: [],
                            sum_5: [],
                            sum_6: [],
                            sum_7: [],
                            sum_8: [],
                            sum_9: [],
                            sum_10: [],
                            sum_11: [],
                            sum_12: [],
                            sum_13: [],
                            sum_14: [],
                            sum_15: [],
                            sum_16: [],
                            sum_17: [],
                            triple_any: [],
                            triple_1: [],
                            triple_2: [],
                            triple_3: [],
                            triple_4: [],
                            triple_5: [],
                            triple_6: [],
                            double_1: [],
                            double_2: [],
                            double_3: [],
                            double_4: [],
                            double_5: [],
                            double_6: [],
                            single_1: [],
                            single_2: [],
                            single_3: [],
                            single_4: [],
                            single_5: [],
                            single_6: [],
                            pair_1_2: [],
                            pair_1_3: [],
                            pair_1_4: [],
                            pair_1_5: [],
                            pair_1_6: [],
                            pair_2_3: [],
                            pair_2_4: [],
                            pair_2_5: [],
                            pair_2_6: [],
                            pair_3_4: [],
                            pair_3_5: [],
                            pair_3_6: [],
                            pair_4_5: [],
                            pair_4_6: [],
                            pair_5_6: []
                     }; // reset danh sách các bản ghi cần xử lý

                     // Reset biến tiền cược các cửa
                     ROOM.betDoorAmount = {
                            big: 0,
                            small: 0,
                            sum_4: 0,
                            sum_5: 0,
                            sum_6: 0,
                            sum_7: 0,
                            sum_8: 0,
                            sum_9: 0,
                            sum_10: 0,
                            sum_11: 0,
                            sum_12: 0,
                            sum_13: 0,
                            sum_14: 0,
                            sum_15: 0,
                            sum_16: 0,
                            sum_17: 0,
                            triple_any: 0,
                            triple_1: 0,
                            triple_2: 0,
                            triple_3: 0,
                            triple_4: 0,
                            triple_5: 0,
                            triple_6: 0,
                            double_1: 0,
                            double_2: 0,
                            double_3: 0,
                            double_4: 0,
                            double_5: 0,
                            double_6: 0,
                            single_1: 0,
                            single_2: 0,
                            single_3: 0,
                            single_4: 0,
                            single_5: 0,
                            single_6: 0,
                            pair_1_2: 0,
                            pair_1_3: 0,
                            pair_1_4: 0,
                            pair_1_5: 0,
                            pair_1_6: 0,
                            pair_2_3: 0,
                            pair_2_4: 0,
                            pair_2_5: 0,
                            pair_2_6: 0,
                            pair_3_4: 0,
                            pair_3_5: 0,
                            pair_3_6: 0,
                            pair_4_5: 0,
                            pair_4_6: 0,
                            pair_5_6: 0
                     }

                     // Reset biến số người cược các cửa
                     ROOM.betPlayerCount = {
                            big: 0,
                            small: 0,
                            sum_4: 0,
                            sum_5: 0,
                            sum_6: 0,
                            sum_7: 0,
                            sum_8: 0,
                            sum_9: 0,
                            sum_10: 0,
                            sum_11: 0,
                            sum_12: 0,
                            sum_13: 0,
                            sum_14: 0,
                            sum_15: 0,
                            sum_16: 0,
                            sum_17: 0,
                            triple_any: 0,
                            triple_1: 0,
                            triple_2: 0,
                            triple_3: 0,
                            triple_4: 0,
                            triple_5: 0,
                            triple_6: 0,
                            double_1: 0,
                            double_2: 0,
                            double_3: 0,
                            double_4: 0,
                            double_5: 0,
                            double_6: 0,
                            single_1: 0,
                            single_2: 0,
                            single_3: 0,
                            single_4: 0,
                            single_5: 0,
                            single_6: 0,
                            pair_1_2: 0,
                            pair_1_3: 0,
                            pair_1_4: 0,
                            pair_1_5: 0,
                            pair_1_6: 0,
                            pair_2_3: 0,
                            pair_2_4: 0,
                            pair_2_5: 0,
                            pair_2_6: 0,
                            pair_3_4: 0,
                            pair_3_5: 0,
                            pair_3_6: 0,
                            pair_4_5: 0,
                            pair_4_6: 0,
                            pair_5_6: 0
                     };

                     // Reset biến dữ liệu cửa
              ROOM.dataDoor = {
                            big: 0,
                            small: 0,
                            sum_4: 0,
                            sum_5: 0,
                            sum_6: 0,
                            sum_7: 0,
                            sum_8: 0,
                            sum_9: 0,
                            sum_10: 0,
                            sum_11: 0,
                            sum_12: 0,
                            sum_13: 0,
                            sum_14: 0,
                            sum_15: 0,
                            sum_16: 0,
                            sum_17: 0,
                            triple_any: 0,
                            triple_1: 0,
                            triple_2: 0,
                            triple_3: 0,
                            triple_4: 0,
                            triple_5: 0,
                            triple_6: 0,
                            double_1: 0,
                            double_2: 0,
                            double_3: 0,
                            double_4: 0,
                            double_5: 0,
                            double_6: 0,
                            single_1: 0,
                            single_2: 0,
                            single_3: 0,
                            single_4: 0,
                            single_5: 0,
                            single_6: 0,
                            pair_1_2: 0,
                            pair_1_3: 0,
                            pair_1_4: 0,
                            pair_1_5: 0,
                            pair_1_6: 0,
                            pair_2_3: 0,
                            pair_2_4: 0,
                            pair_2_5: 0,
                            pair_2_6: 0,
                            pair_3_4: 0,
                            pair_3_5: 0,
                            pair_3_6: 0,
                            pair_4_5: 0,
                            pair_4_6: 0,
                            pair_5_6: 0
                     };


                     // gửi lệnh bắt đầu tới tất cả người trong phòng
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          state: ROOM.state,
                                          session: ROOM.session,
                                          // new_game: true,
                                          call_update: true,
                                   }),
                            ),
                     );

                     // gửi lệnh hiển thị bảng show kết quả máy chọn phím cho dealer đang xem
                     Object.values(ROOM.players).forEach((socket) => {
                            if (
                                   socket &&
                                   socket.readyState === 1 &&
                                   typeof socket.red === "function" &&
                                   socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER
                            ) {
                                   socket.red(
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        state: ROOM.state,
                                                        dealer: { show_confirm_result: false },
                                                 }),
                                          ),
                                   );
                            }
                     });

                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "sicbo",
                                   notify_data: {
                                          type: "info",
                                          message: "Phiên trò chơi đã được hủy bỏ!",
                                   },
                            }),
                     );

              }
};
