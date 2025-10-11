const ActionLocker = require("@Utils/actionLocker");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { GameSicboRatioConfigModel } = require("@Models/game/sicbo/sicbo_ratio_config.model");
const { GameSicboDealerRoomModel } = require("@Models/game/sicbo/sicbo_dealer_room.model");
const { GameSicboOwnerRoomModel } = require("@Models/game/sicbo/sicbo_owner_room.model");
const { GameSicboContractorRoomModel } = require("@Models/game/sicbo/sicbo_contractor_room.model");
const GameSicboSessionService = require("@Services/game/sicbo/session.service");
const GameSicboContractorService = require("@Services/game/sicbo/contractor.service");
const GameSicboUserService = require("@Services/game/sicbo/user.service");

module.exports = async (ws) => {
       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];
       const GameUtils = GAME.UTIL;

       let ALLOW_STATE = [
              ROOM.STATE_ENUM.FINISH,
              ROOM.STATE_ENUM.STOP_BET,
       ];

       const lockAction = {
              key: `sicbo:dealer:start_game:${ROOM.roomCode}`,
              time: 3000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     if (!!ROOM.is_ended) return ws.red(RESP_DATA.SUCCESS(null, "Phòng đã kết thúc!", 500));

                     if (!ALLOW_STATE.includes(ROOM.state))
                            return ws.red(RESP_DATA.SUCCESS(null, "Chưa đến lúc bắt đầu game!", 500));

                     if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            if (ROOM.owner.info == null)
                                   return ws.red(
                                          RESP_DATA.SUCCESS(null, "Không có chủ phòng, không thể bắt đầu!", 500),
                                   );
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
                            }, `Sicbo: Start Session Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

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

                            return ws.red(RESP_DATA.SUCCESS(null, "Đã bắt đầu phiên mới!", 200));
                     } else {
                            return ws.red(RESP_DATA.SUCCESS(
                                   null,
                                   "Phiên trò chơi cũ chưa kết thúc!",
                                   200
                            ));
                     }
              },
              lockAction.time,
       ); // Lock 3000ms

       if (!actionHandle) return ws.red(RESP_DATA.SUCCESS(null, "Phát hiện SPAM phím!", 500));
};
