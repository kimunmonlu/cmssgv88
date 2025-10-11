const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");

module.exports = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;

       data.password = data.password ? data.password : null;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code]) {
              socket.red(
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(null, {
                                   join: { join: false },
                            }),
                     ),
              );
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );
       }

       const ROOM = ROOMS[data.room_code];

       if (!!ROOM.is_locked) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng mở từ : 12h00 đến 00h00 hàng ngày!",
                            },
                     }),
              );
       }

       if (!!ROOM.is_ended) {
              socket.red(
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(null, {
                                   join: { join: false },
                            }),
                     ),
              );
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       if (!!ROOM.is_expired) {
              socket.red(
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(null, {
                                   join: { join: false },
                            }),
                     ),
              );
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này hiện không thể tham gia!",
                            },
                     }),
              );
       }

       if (GameUtils.countPlayerInRoom(ROOM.players) > ROOM.maxPlayers) {
              socket.red(
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(null, {
                                   join: { join: false },
                            }),
                     ),
              );
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã đủ người!",
                            },
                     }),
              );
       }

       if (ROOM.roomPassword !== null && data.password != ROOM.roomPassword) {
              socket.red(
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(null, {
                                   join: { join: false },
                            }),
                     ),
              );
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Mật khẩu phòng không đúng!",
                            },
                     }),
              );
       }

       // kiểm tra và tạo profile cho user trong phòng này
       if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
              if (socket.UID !== ROOM.owner.info.id && !ROOM.listAllowJoin.includes(socket.nickname)) {
                     // gửi thông báo tới chủ phòng
                     MAIN_SOCKET.UTIL.emitTo(
                            ROOM.owner.info.id,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          request_join: {
                                                 room_code: ROOM.roomCode,
                                                 uid: socket.UID,
                                                 username: socket.username,
                                                 nickname: socket.nickname,
                                          },
                                   }),
                            ),
                            ROOM.players,
                     );

                     socket.red(
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(null, {
                                          join: { join: false },
                                   }),
                            ),
                     );
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "info",
                                          message: "Chờ chủ phòng chấp nhận yêu cầu tham gia!",
                                   },
                            }),
                     );
              }

              const user = await GameXocdiaPrivateRoomUserModel.findOne({
                     where: { room_code: ROOM.roomCode, uid: socket.UID },
              });
              if (!user) {
                     await GameXocdiaPrivateRoomUserModel.create({
                            room_code: ROOM.roomCode,
                            uid: socket.UID,
                            username: socket.info.username,
                     });
              }
       }

       socket.GAME_CODE = "XOCDIA";
       socket.ROOM_CODE = ROOM.roomCode;

       GameUtils.addPlayer(ROOM, socket);

       // nếu người vào phòng là dealer thì cập nhật lại dealer
       if (socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER) {
              const dealer = await AppUserModel.findOne({
                     where: {
                            // account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                            id: socket.UID,
                     },
                     attributes: ["id", "account_type", "name", "username", "balance", "nickname"],
              });
              if (dealer) ROOM.dealer.info = dealer;
       }

       // push to chat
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

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            join: {
                                   join: true,
                                   room_code: ROOM.roomCode,
                                   room_password: ROOM.roomPassword,
                            },
                     }),
              ),
       );
};
