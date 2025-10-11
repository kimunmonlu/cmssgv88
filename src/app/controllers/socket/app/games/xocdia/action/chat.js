const ActionLocker = require("@Utils/actionLocker");
const { GameXocdiaChatModel } = require("@Models/game/xocdia/xocdia_chat.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const DEFAULT_LIMIT = 50;

const GetChat = async function (socket, data) {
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

       const cacheAction = {
              key: `xocdia:user:get_chat:${ROOM.roomCode}`,
              time: 15,
       };

       // const checkRedis = await REDIS.get(cacheAction.key);
       // if (checkRedis) return socket.red(SOCKET_RESP_DATA(
       //     SOCKET_EVENT.GAME, GameUtils.RESP_DATA(ROOM.room_code, {
       //         chat: {
       //             get_chat: checkRedis
       //         },
       //         room_code: ROOM.roomCode,
       //     }))
       // );

       const listChat = await GameXocdiaChatModel.findAll({
              where: {
                     room_code: ROOM.roomCode,
                     is_session_end: GameXocdiaChatModel.IS_SESSION_END.FALSE,
              },
              attributes: {
                     exclude: ["deletedAt", "updatedAt", "is_bot", "room_code"],
              },
              order: [["createdAt", "DESC"]],
              limit: limit,
       });

       // cache
       REDIS.setex(cacheAction.key, cacheAction.time, listChat);

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            chat: {
                                   get_chat: listChat,
                            },
                            room_code: ROOM.roomCode,
                     }),
              ),
       );
};

const SendChat = async function (socket, data) {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       if (UTIL.checkMissingKey(data, "message")) return;
       if (UTIL.checkMissingKey(data, "type")) return;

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

       if (!!ROOM.is_locked) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng chơi đã được đóng!",
                            },
                     }),
              );
       }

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

       if (![GameXocdiaChatModel.TYPE_ENUM.TEXT, GameXocdiaChatModel.TYPE_ENUM.EMOJI].includes(data.type))
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Loại chat không hợp lệ!",
                            },
                     }),
              );

       if (data.message.length > 100)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Nội dung chat không được vượt quá 100 ký tự!",
                            },
                     }),
              );

       const lockAction = {
              key: `xocdia:user:send_chat:${ROOM.roomCode}:${socket.UID}`,
              time: 1000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const user = await AppUserModel.findOne({
                            where: { id: socket.UID },
                     });

                     if (!user)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "xocdia",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Người dùng không tồn tại!",
                                          },
                                   }),
                            );

                     if (user.is_block_chat)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "xocdia",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Bạn đã bị cấm chat!",
                                          },
                                   }),
                            );

                     const chat = await GameXocdiaChatModel.create({
                            room_code: ROOM.roomCode,
                            content: data.message,
                            type: data.type,
                            uid: socket.UID,
                            username: socket.username || "",
                            nickname: socket.nickname || "",
                     });

                     return MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          chat: {
                                                 new_chat: {
                                                        type: chat.type,
                                                        color_username: chat.color_username,
                                                        color_content: chat.color_content,
                                                        content: chat.content,
                                                        uid: chat.uid,
                                                        username: chat.username,
                                                        nickname: chat.nickname,
                                                        createdAt: chat.createdAt,
                                                 },
                                          },
                                          room_code: ROOM.roomCode,
                                   }),
                            ),
                     );
              },
              lockAction.time,
              false,
       ); // Lock 300ms

       if (!actionHandle)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );
};

module.exports = function (socket, data) {
       if (void 0 != data.get_chat) GetChat(socket, data.get_chat);
       if (void 0 != data.send_chat) SendChat(socket, data.send_chat);
};
