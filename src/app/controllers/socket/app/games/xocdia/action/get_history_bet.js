const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaRatioConfigModel } = require("@Models/game/xocdia/xocdia_ratio_config.model");

const DEFAULT_LIMIT = 4;
const GetHistoryBetList = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       if (UTIL.checkMissingKey(data, "page")) return;

       const page = data.page >> 0 || 1;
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

       if (!!ROOM.is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       const [totalBet, listBet, totalAll] = await Promise.all([
              GameXocdiaBetOrderModel.count({
                     where: { room_code: ROOM.roomCode, uid: socket.UID },
              }),
              GameXocdiaBetOrderModel.findAll({
                     where: {
                            room_code: ROOM.roomCode,
                            uid: socket.UID,
                            paid: GameXocdiaBetOrderModel.PAID_ENUM.TRUE,
                     },
                     limit,
                     offset: (page - 1) * limit,
                     order: [["createdAt", "DESC"]],
              }),
              GameXocdiaBetOrderModel.findAll({
                     where: {
                            room_code: ROOM.roomCode,
                            uid: socket.UID,
                            paid: GameXocdiaBetOrderModel.PAID_ENUM.TRUE,
                     },
                     attributes: ["total_bet", "total_refurn", "total_win", "total_lose", "session"],
              }),
       ]);

       const listBetNew = await Promise.all(
              listBet.map(async (bet) => {
                     const plainItem = bet.get({ plain: true });
                     const ratioConfig = await GameXocdiaRatioConfigModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   session: bet.session,
                            },
                            attributes: ["fee"],
                     });
                     const session_data = await GameXocdiaSessionModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   session: bet.session,
                            },
                            attributes: ["result"],
                     });
                     return {
                            ...plainItem,
                            fee: UTIL.getFeeAmount(plainItem.total_bet - plainItem.total_refurn, ratioConfig.fee),
                            result: session_data.result,
                     };
              }),
       );

       const cacheAction = {
              key: `xocdia:user:get_history_bet_sum:${ROOM.roomCode}`,
              time: 10,
       };
       let listSumBet;
       const checkRedis = await REDIS.get(cacheAction.key);
       if (checkRedis) listSumBet = checkRedis;
       if (!checkRedis) {
              const listBetSumNew = await Promise.all(
                     totalAll.map(async (bet) => {
                            const plainItem = bet.get({ plain: true });
                            const ratioConfig = await GameXocdiaRatioConfigModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          session: bet.session,
                                   },
                                   attributes: ["fee"],
                            });
                            // console.log(ratioConfig);
                            return {
                                   ...plainItem,
                                   fee: UTIL.getFeeAmount(
                                          plainItem.total_bet - plainItem.total_refurn,
                                          ratioConfig.fee,
                                   ),
                            };
                     }),
              );

              listSumBet = {
                     total_bet: 0,
                     total_refurn: 0,
                     total_win: 0,
                     total_lose: 0,
                     total_fee: 0,
              };
              listBetSumNew.map((item) => {
                     listSumBet.total_bet += item.total_bet;
                     listSumBet.total_refurn += item.total_refurn;
                     listSumBet.total_win += item.total_win;
                     listSumBet.total_lose += item.total_lose;
                     listSumBet.total_fee += item.fee;
              });
       }

       REDIS.setex(cacheAction.key, cacheAction.time, listSumBet);

       // cập nhật số dư cho người chuyển
       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            get_history_bet: {
                                   data: listBetNew,
                                   total: totalBet,
                                   page,
                                   limit,
                                   sum: listSumBet,
                            },
                            room_code: ROOM.roomCode,
                     }),
              ),
       );
};

const GetHistoryBetInfo = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       if (UTIL.checkMissingKey(data, "session")) return;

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
};

module.exports = function (socket, data) {
       if (void 0 != data.get_list) GetHistoryBetList(socket, data.get_list);
       if (void 0 != data.get_info) GetHistoryBetInfo(socket, data.get_info);
};
