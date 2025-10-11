const ActionLocker = require("@Utils/actionLocker");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = async (ws) => {
       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];

       if (!!ROOM.is_ended) return ws.red(RESP_DATA.SUCCESS(null, "Phòng đã kết thúc!", 500));

       if (ROOM.state !== ROOM.STATE_ENUM.WAIT_RESULT)
              return ws.red(RESP_DATA.SUCCESS(null, "Chưa đến lúc xác nhận kết quả!", 500));

       if (ROOM.result_set.length !== 3) {
              return ws.red(RESP_DATA.SUCCESS(null, `Chưa đủ 3 kết quả! Hiện tại có ${ROOM.result_set.length}/3 kết quả: ${ROOM.result_set.join(', ')}`, 500));
       }

       const lockAction = {
              key: `sicbo:dealer:confirm_result:${ROOM.roomCode}`,
              time: 3000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {


                     // Gửi lệnh hiển thị kết quả đang chờ bảng show kết quả máy chọn phím cho dealer đang xem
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
                                                        dealer: {
                                                               set_confirm_result: [],
                                                               show_confirm_result: false,
                                                        },
                                                 }),
                                          ),
                                   );
                            }
                     });


                     // Lưu kết quả vào database
                     let sessionUpdate = null;
                     await DATABASE_UTIL.withTransaction(async (transaction) => {
                            const session = await GameSicboSessionModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          session: ROOM.session,
                                          // completed: GameSicboSessionModel.COMPLETED_ENUM.FALSE,
                                   },
                                   lock: transaction.LOCK.UPDATE,
                                   transaction,
                            });
                            if (session) {
                                   session.result = ROOM.result_set;
                                   session.result_text = GameUtils.getWinningDoorsBoolean(ROOM.result_set)
                                          ? GameSicboSessionModel.RESULT_TEXT_ENUM.BIG
                                          : GameSicboSessionModel.RESULT_TEXT_ENUM.SMALL;
                                   session.completed = GameSicboSessionModel.COMPLETED_ENUM.TRUE;

                                   await session.save({ transaction });
                                   sessionUpdate = session;
                            }
                            return true;
                     }, `Sicbo: Confirm Result Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

                     if (sessionUpdate) {
                            // Clear logs cache
                            const cacheLogsUser = `sicbo:user:get_logs:${ROOM.roomCode}`;
                            const cacheLogsCms = `sicbo:cms:get_logs:${ROOM.roomCode}`;
                            const cacheLogsDealer = `sicbo:dealer:get_logs:${ROOM.roomCode}`;
                            REDIS.delete(cacheLogsUser);
                            REDIS.delete(cacheLogsCms);
                            REDIS.delete(cacheLogsDealer);

                            // Save logs result session
                            ROOM.listResultSession.push(GameUtils.getWinningDoorsBoolean(sessionUpdate.result));

                            // Send finish game
                            await ROOM.finishGame(sessionUpdate, ROOM.result_set);

                            // Clear result_set để chuẩn bị cho ván mới
                            ROOM.result_set = [];

                            return ws.red(RESP_DATA.SUCCESS(null, "Đã xác nhận kết quả và trả thưởng thành công!", 200));
                     } else {
                            return ws.red(RESP_DATA.SUCCESS(null, "Lỗi: Lưu kết quả thất bại!", 500));
                     }
              },
              lockAction.time,
       ); // Lock 3000ms

       if (!actionHandle) return ws.red(RESP_DATA.SUCCESS(null, "Phát hiện SPAM phím!", 500));
};
