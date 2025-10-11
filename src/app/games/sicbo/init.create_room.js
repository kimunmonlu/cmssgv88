const _ = require("lodash"); // Lodash
const GameSicboContants = require("@Utils/contanst/game/sicbo");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { GameSicboRatioConfigModel } = require("@Models/game/sicbo/sicbo_ratio_config.model");
const { GameSicboDealerRoomModel } = require("@Models/game/sicbo/sicbo_dealer_room.model");
const { GameSicboContractorRegisterModel } = require("@Models/game/sicbo/sicbo_contractor_register.model");
const { GameSicboOwnerRoomModel } = require("@Models/game/sicbo/sicbo_owner_room.model");
const { GameSicboPrivateRoomUserModel } = require("@Models/game/sicbo/sicbo_private_room_user.model");
const GameSicboSessionService = require("@Services/game/sicbo/session.service");
const GameSicboUserService = require("@Services/game/sicbo/user.service");
const { AppUserModel } = require("@Models/app/user/user.model");

const InitTaskRoomPublic = require("./init.task_public_room");
// const InitTaskRoomPrivate = require("./init.task_private_room");

let SICBO_GAME = GAMES.SICBO;
const GameUtils = SICBO_GAME.UTIL;
// const sicbo = require("./init");

module.exports = async function (
       ws,
       roomType, // kiểu phòng
       roomCode,
       roomName,
       roomDesc,
       roomPassword,
       roomSettings = {},
) {
       SICBO_GAME["ROOMS"][roomCode] = {};

       let ROOM = SICBO_GAME["ROOMS"][roomCode];
       ROOM.roomCode = roomCode;
       ROOM.roomType = roomType;
       ROOM.roomName = roomName;
       ROOM.roomDesc = roomDesc;
       ROOM.roomPassword = roomPassword;

       const sessionId = await GameSicboSessionService.getNextSessionId(ROOM);
       ROOM.session = sessionId;

       // Thêm các key value từ roomSettings vào ROOM
       Object.assign(ROOM, roomSettings);

       ROOM.ws = ws; // main socket

       ROOM.dealer = {
              info: roomSettings["dealer"].info || null,
              ws: null,
       };

       ROOM.owner = {
              info: roomSettings["owner"].info || null,
              start_balance: 0,
       };

       ROOM.contractor = {
              info: roomSettings["contractor"].info || null,
              start_balance: 0,
       };

       ROOM.listResultSession = []; // danh sách kết quả phiên sẽ dùng để tính toán logic bot vào tiền (true = chẵn, false = lẻ)
       ROOM.listAllowJoin = []; // danh sách người chơi được phép tham gia phòng - áp dụng cho phòng riêng
       ROOM.listAllowJoin.push(roomSettings["dealer"].info?.username); // thêm dealer vào danh sách người chơi được phép tham gia phòng
       ROOM.listPrepLeaveRoom = []; // danh sách người chơi đăng ký thoát phòng

       ROOM.admins = {}; // socket admins trong room
       ROOM.players = {}; // socket players trong room.
       ROOM.currentTime = 0; // thời gian hiện tại đang chạy trong room
       ROOM.STATE_ENUM = GameSicboContants.STATE_ENUM; // các trạng thái state của phòng chơi


       ROOM.state = ROOM.STATE_ENUM.FINISH;
       ROOM.created_at = OS_TIME();
       ROOM.expire_at = OS_TIME().add(ROOM.timeExpire, "seconds");
       ROOM.is_started = false; // đã bắt đầu chơi chưa, kể từ lúc ấn bắt đầu ván mới
       // ROOM.is_expired = true; // phòng đã hết hạn
       // ROOM.is_locked = true; // phòng đã khóa
       // ROOM.is_ended = true; // phòng đã kết thúc
       ROOM.is_owner_leave = false; // chủ phòng đã ra khỏi phòng (đối với phòng riêng)
       ROOM.result_set = []; // danh sách kết quả từ dealer

       ROOM.is_expired = false; // phòng đã hết hạn
       ROOM.is_locked = false; // phòng đã khóa
       ROOM.is_ended = false; // phòng đã kết thúc

       // lặp qua các cửa và gán 0 cho tất cả các cửa
       ROOM.dataDoor = {
              ...Object.fromEntries(
                     Object.values(GameSicboContants.DOOR_ENUM).map(value => [value, 0])
              ),
       };

       ROOM.initDefaultData = async () => {
              // Thêm danh sách bot
              ROOM.LIST_BOT_BET = ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC ? GameUtils.shuffleArray([...GAMES.LIST_BOT]) : [];

              ROOM.betDoorAmount = _.cloneDeep(ROOM.dataDoor);
              ROOM.betPlayerCount = _.cloneDeep(ROOM.dataDoor);
              // tối đa cửa này nhận được bao nhiêu tỷ lệ % theo tiền của người thầu các con vị
              ROOM.betMaxChildDoor = GameUtils.getChildDoorMaxBet(
                     ROOM.ratio,
                     await GameSicboUserService.GetContractorRoomBalance(ROOM),
              );

              ROOM.listBet = []; // danh sách các bản ghi cược hiện tại (có thể bị thay đổi khi cân cửa)
              ROOM.listBetShow = []; // danh sách các bản ghi cược hiện tại (dùng để show dữ liệu client - cms)
              ROOM.listBetEquals = {
                     ...Object.fromEntries(
                            Object.keys(GameSicboContants.DOOR_ENUM).map(key => [key, []])
                     ),
              }; // danh sách các bản ghi cần xử lý

              ROOM.state = ROOM.STATE_ENUM.FINISH;
       };

       // khởi tạo dữ liệu mặc định
       await ROOM.initDefaultData();

       // tạo các bộ đếm, xử lý thưởng v.vv....
       if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) await InitTaskRoomPublic(ROOM);
       // if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) await InitTaskRoomPrivate(ROOM);

       ROOM.getPlayerIngameCount = (real = false) => {
              if (real) return GameUtils.countPlayerInRoom(ROOM.players);
              let playerIngameCount = 0;
              if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     playerIngameCount =
                            GameUtils.countPlayerInRoom(ROOM.players) +
                            (ROOM.bot.status
                                   ? UTIL.getRandomInt(ROOM.bot.showBotOnlineFrom, ROOM.bot.showBotOnlineTo)
                                   : 0);
              }
              if (ROOM.roomType === GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     playerIngameCount = GameUtils.countPlayerInRoom(ROOM.players);
              }
              return playerIngameCount;
       };
       // cập nhật số người chơi trong phòng
       ROOM.intervalPlayerCount = setInterval(() => {
              if (!!ROOM.is_ended) clearInterval(ROOM.intervalPlayerCount);
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   get_info_room: {
                                          player_count: ROOM.getPlayerIngameCount(),
                                   },
                                   room_code: ROOM.roomCode,
                            }),
                     ),
              );
       }, 5000);

       // cập nhật số người chơi trong phòng cho admin
       ROOM.intervalPlayerCountAdmin = setInterval(() => {
              if (!!ROOM.is_ended) clearInterval(ROOM.intervalPlayerCountAdmin);
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.admins,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   get_info_room: {
                                          player_count: ROOM.getPlayerIngameCount(true),
                                   },
                                   room_code: ROOM.roomCode,
                            }),
                     ),
              );
       }, 5000);

       // cập nhật thông tin người thầu vị cho client
       ROOM.intervalContractorInfo = setInterval(async () => {
              if (!!ROOM.is_ended) clearInterval(ROOM.intervalPlayerCount);
              if (ROOM.contractor.info !== null) {
                     let userContractor = null;
                     try {
                            const user = await AppUserModel.findOne({
                                   where: { id: ROOM.contractor.info.id },
                                   attributes: ["id", "username", "nickname", "balance"],
                            });
                            if (user !== null) {
                                   const currentBalance = await GameSicboUserService.GetUserRoomBalance(
                                          ROOM,
                                          ROOM.contractor.info.id,
                                   );
                                   user.balance = currentBalance;
                                   userContractor = user;
                            }
                            ROOM.contractor.info = userContractor;
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.players,
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 get_info_room: {
                                                        contractor: userContractor !== null ? userContractor : null,
                                                 },
                                                 room_code: ROOM.roomCode,
                                          }),
                                   ),
                            );

                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.admins,
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 get_info_room: {
                                                        contractor: userContractor !== null ? userContractor : null,
                                                 },
                                                 room_code: ROOM.roomCode,
                                          }),
                                   ),
                            );
                     } catch (e) {
                            console.log("Sicbo Error Update Contractor Info: ", e);
                     }
              } else {
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          get_info_room: {
                                                 contractor: null,
                                          },
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                     );
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.admins,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          get_info_room: {
                                                 contractor: null,
                                          },
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                     );
              }
       }, 5000);

       ROOM.intervalOwnerInfo = setInterval(async () => {
              if (ROOM.roomType !== GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) return;
              if (!!ROOM.is_ended) clearInterval(ROOM.intervalOwnerInfo);
              if (ROOM.owner.info !== null) {
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.owner.info.id },
                            attributes: ["id", "username", "nickname", "balance"],
                     });
                     if (user !== null) {
                            const currentBalance = await GameSicboUserService.GetUserRoomBalance(
                                   ROOM,
                                   ROOM.owner.info.id,
                            );
                            user.balance = currentBalance;
                            ROOM.owner.info = user;
                     }
              }
       }, 5000);

       await DATABASE_UTIL.withTransaction(async (transaction) => {
              // xóa phòng cũ trong dữ liệu - chỉ áp
              const deleteRoom = await GameSicboRoom.destroy({
                     where: { room_code: ROOM.roomCode },
                     force: true,
                     transaction,
              });

              const roomSettingSave = {
                     ...roomSettings,
              };

              roomSettingSave.dealer = roomSettings["dealer"].info !== null ? roomSettings["dealer"].info.id : null;
              roomSettingSave.owner = roomSettings["owner"].info !== null ? roomSettings["owner"].info.id : null;

              // tạo phòng trong dữ liệu
              const createRoom = await GameSicboRoom.create(
                     {
                            room_code: ROOM.roomCode,
                            room_type: ROOM.roomType,
                            room_name: ROOM.roomName,
                            room_description: ROOM.roomDesc,
                            room_password: ROOM.roomPassword,
                            room_setting: roomSettingSave,
                            is_destroy: GameSicboRoom.IS_DESTROY.FALSE,
                            created_at: ROOM.created_at,
                            expire_at: ROOM.expire_at,
                            is_expired: ROOM.is_expired,
                            is_locked: ROOM.is_locked,
                     },
                     {
                            transaction,
                     },
              );

              // tạo phiên hiện tại
              const randResult = [
                     UTIL.getRandomInt(1, 6),
                     UTIL.getRandomInt(1, 6),
                     UTIL.getRandomInt(1, 6),
              ];
              const createSession = await GameSicboSessionModel.create(
                     {
                            room_code: ROOM.roomCode,
                            session: ROOM.session,
                            result: randResult,
                            result_text: GameUtils.getWinningDoorsBoolean(randResult) ? GameSicboSessionModel.RESULT_TEXT_ENUM.BIG : GameSicboSessionModel.RESULT_TEXT_ENUM.SMALL,
                            is_new: GameSicboSessionModel.IS_NEW.TRUE,
                            completed: GameSicboSessionModel.COMPLETED_ENUM.TRUE,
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


              // bắt buộc phải có thông tin dealer khi tạo phòng
              if (roomSettings["dealer"].info !== null) {
                     const createDealerRoom = await GameSicboDealerRoomModel.create(
                            {
                                   room_code: ROOM.roomCode,
                                   session: ROOM.session,
                                   dealer_uid: roomSettings["dealer"].info.id,
                                   dealer_username: roomSettings["dealer"].info.username,
                                   before_balance: roomSettings["dealer"].info.balance,
                                   after_balance: roomSettings["dealer"].info.balance,
                            },
                            {
                                   transaction,
                            },
                     );
              }

              // nếu có thông tin người chơi làm cái lúc tạo phòng
              if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     if (roomSettings["owner"].info !== null) {
                            const createOwnerRoom = await GameSicboOwnerRoomModel.create(
                                   {
                                          room_code: ROOM.roomCode,
                                          session: ROOM.session,
                                          uid: roomSettings["owner"].info.id,
                                          username: roomSettings["owner"].info.username,
                                          before_balance: roomSettings["owner"].info.balance,
                                          after_balance: roomSettings["owner"].info.balance,
                                   },
                                   {
                                          transaction,
                                   },
                            );
                            const createUserOwnerPrivateRoom = await GameSicboPrivateRoomUserModel.create(
                                   {
                                          room_code: ROOM.roomCode,
                                          is_owner: GameSicboPrivateRoomUserModel.IS_OWNER.TRUE,
                                          uid: roomSettings["owner"].info.id,
                                          username: roomSettings["owner"].info.username,
                                          balance: roomSettings["owner"].info.balance,
                                   },
                                   {
                                          transaction,
                                   },
                            );
                            // // chủ phòng là người nhận thầu vị đầu tiên
                            // const createContractorRoom = await GameSicboContractorRoomModel.create({
                            //     room_code: ROOM.roomCode,
                            //     session: ROOM.session,
                            //     uid: roomSettings["owner"].info.id,
                            //     username: roomSettings["owner"].info.username,
                            //     before_balance: roomSettings["owner"].info.balance,
                            //     after_balance: roomSettings["owner"].info.balance,
                            // }, {
                            //     transaction
                            // });

                            // tạo đăng ký thầu vị mặc định là chủ phòng
                            const createContractorReg = await GameSicboContractorRegisterModel.create(
                                   {
                                          room_code: ROOM.roomCode,
                                          uid: roomSettings["owner"].info.id,
                                          username: roomSettings["owner"].info.username,
                                          is_current: GameSicboContractorRegisterModel.IS_CURRENT_ENUM.TRUE,
                                          status: GameSicboContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                          description: "Chủ phòng bắt đầu nhận thầu vị!",
                                   },
                                   {
                                          transaction,
                                   },
                            );

                            ROOM.contractor = {
                                   info: roomSettings["owner"].info,
                            };
                     }
              }
       }, "Sicbo: Create Default Room");

       console.log(`>>>> Sicbo: Phòng ${roomCode} đã được tạo.`);
       return true;
};
