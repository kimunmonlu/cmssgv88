const ActionLocker = require("@Utils/actionLocker");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = async (ws, result, data) => {
       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];

       const lockAction = {
              key: `xocdia:dealer:result_game:${ROOM.roomCode}`,
              time: 3000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     if (!!ROOM.is_ended) return ws.red(RESP_DATA.SUCCESS(null, "Phòng đã kết thúc!", 500));

                     if (ROOM.state !== ROOM.STATE_ENUM.WAIT_RESULT)
                            return ws.red(RESP_DATA.SUCCESS(null, "Chưa đến lúc trả kết quả!", 500));

                     if (UTIL.checkMissingKey(data, "confirm"))
                            return ws.red(RESP_DATA.ERROR(400, "Thiếu tham số confirm!", data));

                     if (typeof data.confirm !== "boolean")
                            return ws.red(RESP_DATA.ERROR(400, "Tham số confirm chỉ cho phép boolean!", data));

                     if (data.confirm == false) {
                            // gửi lệnh hiển thị kết quả đang chờ bảng show kết quả máy chọn phím cho dealer đang xem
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
                                                                      set_confirm_result: result,
                                                               },
                                                        }),
                                                 ),
                                          );
                                   }
                            });

                            return ws.red(RESP_DATA.SUCCESS(null, "Gửi lệnh đến bàn trong game!", 200));
                     }

                     let sessionUpdate = null;

                     await DATABASE_UTIL.withTransaction(async (transaction) => {
                            const session = await GameXocdiaSessionModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          session: ROOM.session,
                                          completed: GameXocdiaSessionModel.COMPLETED_ENUM.FALSE,
                                   },
                                   lock: transaction.LOCK.UPDATE,
                                   transaction,
                            });
                            if (session) {
                                   session.result = result;
                                   session.result_text = GameUtils.getWinningDoorsBoolean(result)
                                          ? GameXocdiaSessionModel.RESULT_TEXT_ENUM.EVEN
                                          : GameXocdiaSessionModel.RESULT_TEXT_ENUM.ODD;
                                   session.result_face = GameUtils.getWinningDoorsText2(result);

                                   await session.save({ transaction });
                                   // await session.reload({ transaction }); // 🔥 Reload để kiểm tra đã lưu
                                   sessionUpdate = session;
                            }
                            return true;
                     }, `XocDia: Save Result Room: ${ROOM.roomCode}, Session: ${ROOM.session}`);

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
                            return ws.red(RESP_DATA.SUCCESS(null, "Lỗi: Lưu kết quả thất bại!", 500));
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
