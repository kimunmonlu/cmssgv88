const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");

module.exports = async (socket, data) => {
       if (
              UTIL.checkMissingKey(data, "room_code") ||
              UTIL.checkMissingKey(data, "uid") ||
              UTIL.checkMissingKey(data, "username") ||
              UTIL.checkMissingKey(data, "nickname")
       )
              return;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code])
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOMS[data.room_code].is_locked) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng chơi đã được đóng!",
                            },
                     }),
              );
       }

       const ROOM = ROOMS[data.room_code];

       if (!!ROOM.is_ended) {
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

       // kiểm tra và tạo profile cho user trong phòng này
       if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
              if (!ROOM.listAllowJoin.includes(data.nickname)) ROOM.listAllowJoin.push(data.nickname);

              const user = await GameXocdiaPrivateRoomUserModel.findOne({
                     where: { room_code: ROOM.roomCode, uid: data.uid },
              });
              if (!user) {
                     await GameXocdiaPrivateRoomUserModel.create({
                            room_code: ROOM.roomCode,
                            uid: data.uid,
                            username: data.username,
                     });
              }
       }

       const socketTarget = MAIN_SOCKET.users[String(data.uid)];
       if (socketTarget) {
              socketTarget.GAME_CODE = "XOCDIA";
              socketTarget.ROOM_CODE = ROOM.roomCode;

              GameUtils.addPlayer(ROOM, socketTarget);

              // nếu người vào phòng là dealer thì cập nhật lại dealer
              if (socketTarget.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER) {
                     const dealer = await AppUserModel.findOne({
                            where: {
                                   // account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER,
                                   id: socketTarget.UID,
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

              // gửi thông báo tới nguười dùng
              MAIN_SOCKET.UTIL.emitTo(
                     data.uid,
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "success",
                                   message: "Yêu cầu tham gia được chấp nhận!",
                            },
                     }),
                     ROOM.players,
              );

              setTimeout(() => {
                     socketTarget.red(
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
              }, 1000);
       }

       return;
};
