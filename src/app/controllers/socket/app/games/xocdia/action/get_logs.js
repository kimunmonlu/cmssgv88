const { Op, Sequelize } = require("sequelize");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const DEFAULT_LIMIT = 100;

module.exports = async function (socket, data) {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       const limit = data && typeof data.limit === "number" && data.limit > 1 ? Math.floor(data.limit) : DEFAULT_LIMIT;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       // if (!!ROOM.is_ended) {
       //     return socket.red(SOCKET_RESP_DATA(
       //         SOCKET_EVENT.NOTIFICATION, {
       //         notify_type: "common",
       //         notify_data: {
       //             type: "error",
       //             message: "Phòng này đã kết thúc!"
       //         }
       //     }));
       // }

       const cacheAction = {
              key: `xocdia:user:get_logs:${ROOM.roomCode}`,
              time: 30,
       };

       const checkRedis = await REDIS.get(cacheAction.key);
       if (checkRedis)
              return socket.red(
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.room_code, {
                                   get_logs: checkRedis,
                                   room_code: ROOM.roomCode,
                            }),
                     ),
              );

       const [SessionResults, countEven, countOdd] = await Promise.all([
              GameXocdiaSessionModel.findAll({
                     where: {
                            room_code: ROOM.roomCode,
                            is_new: GameXocdiaSessionModel.IS_NEW.FALSE,
                            [Op.or]:{
                                   completed: GameXocdiaSessionModel.COMPLETED_ENUM.TRUE,
                                   is_cancelled:true
                            },
                            is_session_end: GameXocdiaSessionModel.IS_SESSION_END.FALSE,
                     },
                     attributes: ["session", "result","is_cancelled"],
                     order: [["session", "DESC"]],
                     limit,
              }),
              GameXocdiaSessionModel.count({
                     where: {
                            room_code: ROOM.roomCode,
                            is_new: GameXocdiaSessionModel.IS_NEW.FALSE,
                            completed: GameXocdiaSessionModel.COMPLETED_ENUM.TRUE,
                            result_text: GameXocdiaSessionModel.RESULT_TEXT_ENUM.EVEN,
                            is_session_end: GameXocdiaSessionModel.IS_SESSION_END.FALSE,
                     },
              }),
              GameXocdiaSessionModel.count({
                     where: {
                            room_code: ROOM.roomCode,
                            is_new: GameXocdiaSessionModel.IS_NEW.FALSE,
                            completed: GameXocdiaSessionModel.COMPLETED_ENUM.TRUE,
                            result_text: GameXocdiaSessionModel.RESULT_TEXT_ENUM.ODD,
                            is_session_end: GameXocdiaSessionModel.IS_SESSION_END.FALSE,
                     },
              }),
       ]);

       // Gán thêm key `door_win` cho từng kết quả
       const SessionResultsWithWin = SessionResults.map((item) => {
              const plainItem = item.get({ plain: true }); // chuyển từ Sequelize instance thành object thường
              return {
                     ...plainItem,
                     door_win: GameUtils.getXocDiaWinningDoors(plainItem.result),
              };
       });

       let dataLogs = {
              data: SessionResultsWithWin,
              total_even: countEven,
              total_odd: countOdd,
       };

       // cache
       REDIS.setex(cacheAction.key, cacheAction.time, dataLogs);

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            get_logs: dataLogs,
                            room_code: ROOM.roomCode,
                     }),
              ),
       );
};
