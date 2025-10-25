const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { Op } = require("sequelize");
const DEFAULT_LIMIT = 100;

module.exports = async function (socket, data) {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       const limit = data && typeof data.limit === "number" && data.limit > 1 ? Math.floor(data.limit) : DEFAULT_LIMIT;

       const GAME = GAMES.SICBO;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "sicbo",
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
              key: `sicbo:user:get_logs:${ROOM.roomCode}`,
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

       const [SessionResults, countBig, countSmall] = await Promise.all([
              GameSicboSessionModel.findAll({
                     where: {
                            room_code: ROOM.roomCode,
                            is_new: GameSicboSessionModel.IS_NEW.FALSE,
                             [Op.or]:{
                                   completed: GameSicboSessionModel.COMPLETED_ENUM.TRUE,
                                   is_cancelled:true
                            },
                            is_session_end: GameSicboSessionModel.IS_SESSION_END.FALSE,
                     },
                     attributes: ["session", "result","is_cancelled"],
                     order: [["session", "DESC"]],
                     limit,
              }),
              GameSicboSessionModel.count({
                     where: {
                            room_code: ROOM.roomCode,
                            is_new: GameSicboSessionModel.IS_NEW.FALSE,
                            completed: GameSicboSessionModel.COMPLETED_ENUM.TRUE,
                            result_text: GameSicboSessionModel.RESULT_TEXT_ENUM.BIG,
                            is_session_end: GameSicboSessionModel.IS_SESSION_END.FALSE,
                     },
              }),
              GameSicboSessionModel.count({
                     where: {
                            room_code: ROOM.roomCode,
                            is_new: GameSicboSessionModel.IS_NEW.FALSE,
                            completed: GameSicboSessionModel.COMPLETED_ENUM.TRUE,
                            result_text: GameSicboSessionModel.RESULT_TEXT_ENUM.SMALL,
                            is_session_end: GameSicboSessionModel.IS_SESSION_END.FALSE,
                     },
              }),
       ]);

       // Gán thêm key `door_win` cho từng kết quả
       const SessionResultsWithWin = SessionResults.map((item) => {
              const plainItem = item.get({ plain: true }); // chuyển từ Sequelize instance thành object thường
              return {
                     ...plainItem,
                     door_win: GameUtils.getSicboWinningDoors(plainItem.result),
              };
       });

       let dataLogs = {
              data: SessionResultsWithWin,
              total_big: countBig,
              total_small: countSmall,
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
