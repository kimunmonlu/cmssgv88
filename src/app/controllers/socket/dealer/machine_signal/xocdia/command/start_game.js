const ActionLocker = require("@Utils/actionLocker");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaRatioConfigModel } = require("@Models/game/xocdia/xocdia_ratio_config.model");
const { GameXocdiaDealerRoomModel } = require("@Models/game/xocdia/dealer_room.model");
const { GameXocdiaOwnerRoomModel } = require("@Models/game/xocdia/owner_room.model");
const { GameXocdiaContractorRoomModel } = require("@Models/game/xocdia/contractor_room.model");
const GameXocdiaSessionService = require("@Services/game/xocdia/session.service");
const GameXocdiaContractorService = require("@Services/game/xocdia/contractor.service");
const GameXocdiaUserService = require("@Services/game/xocdia/user.service");

module.exports = async (ws) => {
       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];
       const GameUtils = GAME.UTIL;

       let ALLOW_STATE = [
              ROOM.STATE_ENUM.FINISH,
              ROOM.STATE_ENUM.STOP_BET_NORMAL,
              // ROOM.STATE_ENUM.STOP_BET_BIG
       ];

       const lockAction = {
              key: `xocdia:dealer:start_game:${ROOM.roomCode}`,
              time: 3000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     if (!!ROOM.is_ended) return ws.red(RESP_DATA.SUCCESS(null, "Phòng đã kết thúc!", 500));

                     if (!ALLOW_STATE.includes(ROOM.state))
                            return ws.red(RESP_DATA.SUCCESS(null, "Chưa đến lúc bắt đầu game!", 500));

                     if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            if (ROOM.owner.info == null)
                                   return ws.red(
                                          RESP_DATA.SUCCESS(null, "Không có chủ phòng, không thể bắt đầu!", 500),
                                   );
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
                            }, `XocDia: Start Session Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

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
                     // return ws.red(RESP_DATA.SUCCESS(
                     //     null,
                     //     "ok",
                     //     200
                     // ));
              },
              lockAction.time,
       ); // Lock 300ms

       if (!actionHandle) return ws.red(RESP_DATA.SUCCESS(null, "Phát hiện SPAM phím!", 500));
};
