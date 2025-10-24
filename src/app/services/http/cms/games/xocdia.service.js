const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaDealerRoomModel } = require("@Models/game/xocdia/dealer_room.model");
const { GameXocdiaOwnerRoomModel } = require("@Models/game/xocdia/owner_room.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaContractorRegisterModel } = require("@Models/game/xocdia/xocdia_contractor_register.model");
const GameXocdiaUserService = require("@Services/game/xocdia/user.service");
const GameXocdiaContractorService = require("@Services/game/xocdia/contractor.service");
const { GameXocdiaBalanceFluctModel } = require("@Models/game/xocdia/xocdia_balance_fluct.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const GameLogProfitService = require("@Services/game/xocdia/log_profit.service");
const GameXocdiaDoorEnum = require("@Utils/contanst/game/xocdia");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");

const ActionLocker = require("@Utils/actionLocker");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaRatioConfigModel } = require("@Models/game/xocdia/xocdia_ratio_config.model");
const { GameXocdiaContractorRoomModel } = require("@Models/game/xocdia/contractor_room.model");
const GameXocdiaSessionService = require("@Services/game/xocdia/session.service");

const createRoom = require("../../../../games/xocdia/init.create_room");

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
              if (!Object.values(GameXocdiaRoom.ROOM_TYPE_ENUM).includes(roomType))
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

              const room = await GameXocdiaRoom.findOne({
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
              if (roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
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

              const createXocdiaRoom = await createRoom(
                     MAIN_SOCKET, // main socket
                     roomType, // room type
                     roomCode, // room code
                     roomName, // room name
                     roomDesc, // room description
                     roomPassword,
                     roomSettings,
              );

              if (createXocdiaRoom) {
                     let XOCDIA_GAME = GAMES.XOCDIA;
                     XOCDIA_GAME.ROOMS[roomCode].startRoomExprireTime();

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
                     GameXocdiaRoom.count({ where: match, distinct }), // Count query
                     GameXocdiaRoom.scope(assocScopes).findAll({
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
                            const GAME = GAMES["XOCDIA"];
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
                                                 const currentBalance = await GameXocdiaUserService.GetUserRoomBalance(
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
                                                 const currentBalance = await GameXocdiaUserService.GetUserRoomBalance(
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
              const room = await GameXocdiaRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["XOCDIA"];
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
              const room = await GameXocdiaRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["XOCDIA"];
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
                                   GameXocdiaDealerRoomModel.findOne({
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

                     const createDealerRoom = await GameXocdiaDealerRoomModel.create({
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
                            GameXocdiaDealerRoomModel.findOne({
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
              const room = await GameXocdiaRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["XOCDIA"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];
              const GameUtils = GAME.UTIL;

              if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

              if (action == "update") {
                     if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC)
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
                                   GameXocdiaOwnerRoomModel.findOne({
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

                     const createOwnerRoom = await GameXocdiaOwnerRoomModel.create({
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
                            GameXocdiaOwnerRoomModel.findOne({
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
              const room = await GameXocdiaRoom.findOne({
                     where: { room_code: data.room_code },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              const GAME = GAMES["XOCDIA"];
              const ROOMS = GAME.ROOMS;
              const ROOM = ROOMS[room.room_code];
              const GameUtils = GAME.UTIL;

              if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

              if (ROOM.state !== ROOM.STATE_ENUM.FINISH) return RESP_DATA.ERROR(500, "Phiên trò chơi chưa kết thúc.");

              ROOM["roomName"] = data["room_name"];
              ROOM["roomDesc"] = data["roomDesc"];
              ROOM["roomPassword"] = data["roomPassword"] == "" ? null : data["roomPassword"];
              ROOM["timeExpire"] = data["timeExpire"];
              ROOM["timeNormalBet"] = data["timeNormalBet"];
              ROOM["timeBigBet"] = data["timeBigBet"];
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
              const room = await GameXocdiaRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
              if (room.room_type == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC)
                     return RESP_DATA.ERROR(404, "Không thể thay đổi số dư chủ phòng cho phòng chung.");

              const GAME = GAMES["XOCDIA"];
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

              const xocdiaPrivateRoomUser = await GameXocdiaPrivateRoomUserModel.findOne({
                     where: {
                            room_code: ROOM.roomCode,
                            is_owner: GameXocdiaPrivateRoomUserModel.IS_OWNER.TRUE,
                     },
              });

              if (!xocdiaPrivateRoomUser) return RESP_DATA.ERROR(404, "Không tìm thấy người dùng này!");

              // nếu là lần đầu cập nhật số dư thì lưu lại số dư ban đầu
              if (xocdiaPrivateRoomUser.before_balance == 0 && xocdiaPrivateRoomUser.total_balance_provided == 0) {
                     xocdiaPrivateRoomUser.before_balance = balance;
              }
              const userBeforeBalance = xocdiaPrivateRoomUser.balance;
              xocdiaPrivateRoomUser.balance += balance;
              xocdiaPrivateRoomUser.total_balance_provided += balance;
              const userAfterBalance = xocdiaPrivateRoomUser.balance;
              await xocdiaPrivateRoomUser.save();

              user.balance = xocdiaPrivateRoomUser.balance;

              ROOM.owner.info = user;

              await GameXocdiaBalanceFluctModel.createBalaceFluct(
                     admin.id,
                     admin.username,
                     ROOM.roomCode,
                     ROOM.session,
                     user.id,
                     user.username,
                     GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                     GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_PUBLISHER_TRANSFER_TO_OWNER,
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

              return RESP_DATA.SUCCESS(xocdiaPrivateRoomUser);
       },
       GetRoomUser: async function (roomCode) {
              const room = await GameXocdiaPrivateRoomUserModel.findAll({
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
                     const room = await GameXocdiaRoom.findOne({
                            where: { room_code: roomCode },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const [resultSession] = await sequelize.query(
                            `UPDATE game_xocdia_sessions
                SET is_session_end = true
                WHERE room_code = :roomCode`,
                            {
                                   replacements: { roomCode: room.room_code },
                                   type: sequelize.QueryTypes.UPDATE,
                            },
                     );

                     const [resultChat] = await sequelize.query(
                            `UPDATE game_xocdia_chat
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
                     const room = await GameXocdiaRoom.findOne({
                            where: { room_code: roomCode },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["XOCDIA"];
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
                     const room = await GameXocdiaRoom.findOne({
                            where: { room_code: roomCode },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["XOCDIA"];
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
                            const contractorBalance = await GameXocdiaUserService.GetUserRoomBalance(
                                   ROOM,
                                   ROOM.contractor.info.id,
                            );
                            await GameXocdiaContractorRegisterModel.update(
                                   {
                                          status: GameXocdiaContractorRegisterModel.STATUS_ENUM.REJECT,
                                          end_time: OS_TIME(),
                                          after_balance: contractorBalance,
                                   },
                                   {
                                          where: {
                                                 room_code: ROOM.roomCode,
                                                 status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                          },
                                   },
                            );
                     }
                     // lưu thông tin các trường hợp đăng ký thầu vị còn lại mà chưa được làm thầu vị
                     GameXocdiaContractorRegisterModel.update(
                            {
                                   status: GameXocdiaContractorRegisterModel.STATUS_ENUM.REJECT,
                                   end_time: OS_TIME(),
                            },
                            {
                                   where: {
                                          room_code: ROOM.roomCode,
                                          status: GameXocdiaContractorRegisterModel.STATUS_ENUM.PENDING,
                                   },
                            },
                     );

                     if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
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
                     GameXocdiaContractorRegisterModel.count({
                            where: match,
                            distinct,
                     }), // Count query
                     GameXocdiaContractorRegisterModel.scope(assocScopes).findAll({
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
                            const listBet = await GameXocdiaContractorBetOrderModel.findAll({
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
              const room = await GameXocdiaRoom.findOne({
                     where: { room_code: roomCode },
              });
              if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

              const GAME = GAMES["XOCDIA"];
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
                     clearInterval(ROOM.taskNormalBetInterval);
                     clearInterval(ROOM.taskBigBetInterval);

                     const listBet = await GameXocdiaBetOrderModel.findAll({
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


                     if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            // hoàn tiền cược cho người chơi
                            const updatePromises = Object.keys(list_refund).map(async (uid) => {
                                   if (list_refund[uid] > 0) {
                                          const user = await GameXocdiaUserModel.findOne({ where: { uid } });
                                          if (user) {
                                                 let userBeforeBalance = user.balance;
                                                 user.balance += list_refund[uid];
                                                 let userAfterBalance = user.balance;

                                                 await GameXocdiaBalanceFluctModel.createBalaceFluct(
                                                        admin.id,
                                                        admin.username,
                                                        user.id,
                                                        user.username,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                                        GameXocdiaBalanceFluctModel.TRANSACTION_TYPE_ENUM.ADMIN_CANCEL_SESSION,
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
                     if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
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
                                                        AppUserBalanceFluctModel.GAME_NAME.XOCDIA,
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
                                          title: `Hoàn cược Xóc Đĩa`,
                                          content: `Hệ thống đã hoàn trả tiền cược cho bạn\n${UTIL.numberWithCommas(list_refund[uid])} trong trò chơi Xóc Đĩa,\nphòng ${ROOM.roomCode} phiên #${ROOM.session}.`,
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
                            even: [],
                            even_low: [],
                            even_high: [],
                            odd: [],
                            odd_low: [],
                            odd_high: [],
                            red3: [],
                            red4: [],
                            white3: [],
                            white4: [],
                     };

                     // Reset biến tiền cược các cửa
                     ROOM.betDoorAmount = {
                            even: 0,
                            even_low: 0,
                            even_high: 0,
                            odd: 0,
                            odd_low: 0,
                            odd_high: 0,
                            red3: 0,
                            red4: 0,
                            white3: 0,
                            white4: 0,
                     };

                     // Reset biến số người cược các cửa
                     ROOM.betPlayerCount = {
                            even: 0,
                            even_low: 0,
                            even_high: 0,
                            odd: 0,
                            odd_low: 0,
                            odd_high: 0,
                            red3: 0,
                            red4: 0,
                            white3: 0,
                            white4: 0,
                     };

                     // Reset biến dữ liệu cửa
                     ROOM.dataDoor = {
                            even: 0,
                            even_low: 0,
                            even_high: 0,
                            odd: 0,
                            odd_low: 0,
                            odd_high: 0,
                            red3: 0,
                            red4: 0,
                            white3: 0,
                            white4: 0,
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
                                   notify_type: "xocdia",
                                   notify_data: {
                                          type: "info",
                                          message: "Phiên trò chơi đã được hủy bỏ!",
                                   },
                            }),
                     );

                    await GameXocdiaSessionModel.update(
                     { is_cancelled: true },
                     {
                     where: { room_code: ROOM.roomCode, session: ROOM.session-1 },
                     }
                     );
                     // clean bet data
                     await GameXocdiaBetOrderModel.destroy({
                            where: {
                                   room_code: ROOM.roomCode,
                                   session: ROOM.session,
                            },
                     });

                     return RESP_DATA.SUCCESS({
                            room_code: ROOM.roomCode,
                            is_locked: ROOM.is_locked,
                     });
              } else {
                     return RESP_DATA.ERROR(500, "Chưa thể hủy cược bây giờ.");
              }
       },


       ManagerSession: {
              StartSession: async function (admin, body) {
                     const { room_code } = body;
                     const room = await GameXocdiaRoom.findOne({
                            where: { room_code: room_code },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");
                     const GAME = GAMES["XOCDIA"];
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];
                     const GameUtils = GAME.UTIL;

                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

                     let ALLOW_STATE = [
                            ROOM.STATE_ENUM.FINISH,
                            ROOM.STATE_ENUM.STOP_BET_NORMAL,
                            // ROOM.STATE_ENUM.STOP_BET_BIG
                     ];

                     const lockAction = {
                            key: `xocdia:cms:start_game:${ROOM.roomCode}`,
                            time: 3000, // ms
                     };

                     let response = {};

                     const actionHandle = await ActionLocker.lockAndRun(
                            lockAction.key,
                            async () => {
                                   if (!!ROOM.is_ended) return response = RESP_DATA.ERROR(404, "Phòng đã kết thúc!");

                                   if (!ALLOW_STATE.includes(ROOM.state)) return response = RESP_DATA.ERROR(404, "Chưa đến lúc bắt đầu game!");

                                   if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                                          if (ROOM.owner.info == null) return response = RESP_DATA.ERROR(404, "Không có chủ phòng, không thể bắt đầu!");
                                   }

                                   if (ROOM.state == ROOM.STATE_ENUM.STOP_BET_NORMAL) {
                                          ROOM.startTaskBigBet();
                                   }

                                   if (ROOM.state == ROOM.STATE_ENUM.FINISH) {
                                          // gắn lại phiên = phiên cũ + 1
                                          const sessionId = await GameXocdiaSessionService.getNextSessionId(ROOM);
                                          ROOM.session = sessionId;

                                          await DATABASE_UTIL.withTransaction(async (transaction) => {
                                                 const randResult = [
                                                        Math.random() >= 0.5,
                                                        Math.random() >= 0.5,
                                                        Math.random() >= 0.5,
                                                        Math.random() >= 0.5,
                                                 ];
                                                 // tạo phiên hiện tại
                                                 const createSession = await GameXocdiaSessionModel.create(
                                                        {
                                                               room_code: ROOM.roomCode,
                                                               session: ROOM.session,
                                                               result: randResult,
                                                               result_text: GameUtils.getWinningDoorsBoolean(randResult)
                                                                      ? GameXocdiaSessionModel.RESULT_TEXT_ENUM.EVEN
                                                                      : GameXocdiaSessionModel.RESULT_TEXT_ENUM.ODD,
                                                               result_face: GameUtils.getWinningDoorsText2(randResult),
                                                               completed: GameXocdiaSessionModel.COMPLETED_ENUM.FALSE,
                                                        },
                                                        {
                                                               transaction,
                                                        },
                                                 );
                                                 const createRatioConfig = await GameXocdiaRatioConfigModel.create(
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
                                                        const createDealerRoom = await GameXocdiaDealerRoomModel.create(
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
                                                 if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                                                        if (ROOM.owner.info !== null) {
                                                               const createOwnerRoom = await GameXocdiaOwnerRoomModel.create(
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
                                          }, `XocDia: Cms Start Session Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

                                          // reject người thầu vị cũ nếu đang active nhưng hết thời gian giữ thầu vị
                                          GameXocdiaContractorService.setRejectContractorByTimeHolding(ROOM);

                                          // chỉ định người thầu vị cho phiên chơi
                                          const setUserContractor = await GameXocdiaContractorService.setNextContractor(ROOM);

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
                                          GameXocdiaContractorService.setTimeHoldingContractor(ROOM, setUserContractor);

                                          // set balance đầu phiên cho người thầu vị và chủ phòng
                                          GameXocdiaUserService.setStartBalance(ROOM);

                                          // khởi tạo dữ liệu mặc định
                                          await ROOM.initDefaultData();
                                          // chạy bộ đếm giây
                                          ROOM.startTaskNormalBet();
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
                     const room = await GameXocdiaRoom.findOne({
                            where: { room_code: room_code },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["XOCDIA"];
                     const GameUtils = GAME.UTIL;
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];

                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");
                     const lockAction = {
                            key: `xocdia:cms:set_stop_session_game:${ROOM.roomCode}`,
                            time: 3000, // ms
                     };

                     let response = {};

                     const actionHandle = await ActionLocker.lockAndRun(
                            lockAction.key,
                            async () => {
                                   if (!!ROOM.is_ended) return response = RESP_DATA.ERROR(404, "Phòng đã kết thúc!");

                                   //=== bắt hệ thống nhảy thẳng đến thời gian trả kết quả ==/

                                   // nếu đang chạy bộ giây thứ nhất
                                   if (ROOM.state == ROOM.STATE_ENUM.START_NORMAL_BET && ROOM.state != ROOM.STATE_ENUM.REFURN_BET) {
                                          // hủy đếm
                                          clearInterval(ROOM.taskNormalBetInterval);
                                          // set lại giây hiện tại về 0
                                          ROOM.currentTime = 0;

                                          // cân bằng tiền cửa thường
                                          ROOM.state = ROOM.STATE_ENUM.REFURN_BET;
                                          await ROOM.equalsNormalBet();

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

                                          ROOM.state = ROOM.STATE_ENUM.STOP_BET_NORMAL;
                                   }

                                   // nếu đang chạy bộ giây thứ nhất
                                   if (ROOM.state == ROOM.STATE_ENUM.START_BIG_BET && ROOM.state != ROOM.STATE_ENUM.REFURN_BET) {
                                          // hủy đếm
                                          clearInterval(ROOM.taskBigBetInterval);
                                          // set lại giây hiện tại về 0
                                          ROOM.currentTime = 0;

                                          // cân bằng tiền cửa thường
                                          ROOM.state = ROOM.STATE_ENUM.REFURN_BET;
                                          await ROOM.equalsBigBet();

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

                                          ROOM.state = ROOM.STATE_ENUM.STOP_BET_BIG;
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
                     const room = await GameXocdiaRoom.findOne({
                            where: { room_code: room_code },
                     });
                     if (!room) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong dữ liệu hệ thống.");

                     const GAME = GAMES["XOCDIA"];
                     const GameUtils = GAME.UTIL;
                     const ROOMS = GAME.ROOMS;
                     const ROOM = ROOMS[room.room_code];

                     if (!ROOM) return RESP_DATA.ERROR(404, "Không tìm thấy phòng này trong máy chủ.");

                     const lockAction = {
                            key: `xocdia:cms:set_end_session_game:${ROOM.roomCode}`,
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
                                          const completed = ROOM.is_started ? GameXocdiaSessionModel.COMPLETED_ENUM.FALSE: GameXocdiaSessionModel.COMPLETED_ENUM.TRUE;

                                          const session = await GameXocdiaSessionModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        session: ROOM.session,
                                                        // completed: completed,
                                                 },
                                                 lock: transaction.LOCK.UPDATE,
                                                 transaction,
                                          });
                                          // console.log({
                                          //        room_code: ROOM.roomCode,
                                          //        session: ROOM.session,
                                          //        // completed: completed,
                                          // });

                                          if (session) {
                                                 session.result = result;
                                                 session.result_text = GameUtils.getWinningDoorsBoolean(result)
                                                        ? GameXocdiaSessionModel.RESULT_TEXT_ENUM.EVEN
                                                        : GameXocdiaSessionModel.RESULT_TEXT_ENUM.ODD;
                                                 session.result_face = GameUtils.getWinningDoorsText2(result);

                                                 await session.save({ transaction });
                                                 // await session.reload({ transaction }); // 🔥 Reload để kiểm tra đã lưu
                                                 sessionUpdate = session;
                                                 // ROOM.is_started = true;
                                          }
                                          return true;
                                   }, `XocDia: Cms Set End Game Save Result Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

                                   // console.log(sessionUpdate);

                                   if (sessionUpdate) {
                                          // clear logs cache
                                          const cacheLogsUser = `xocdia:user:get_logs:${ROOM.roomCode}`;
                                          const cacheLogsCms = `xocdia:cms:get_logs:${ROOM.roomCode}`;
                                          const cacheLogsDealer = `xocdia:dealer:get_logs:${ROOM.roomCode}`;
                                          REDIS.delete(cacheLogsUser);
                                          REDIS.delete(cacheLogsCms);
                                          REDIS.delete(cacheLogsDealer);

                                          // save logs result session
                                          ROOM.listResultSession.push(GameUtils.getWinningDoorsBoolean(sessionUpdate.result));

                                          // send finish game
                                          await ROOM.finishGame(sessionUpdate, result);
                                   } else {
                                          return response = RESP_DATA.ERROR(404, "Lỗi: Lưu kết quả thất bại!");
                                   }
                                   // return ws.red(RESP_DATA.SUCCESS(
                                   //     null,
                                   //     "ok",
                                   //     200
                                   // ));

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
       }
};
