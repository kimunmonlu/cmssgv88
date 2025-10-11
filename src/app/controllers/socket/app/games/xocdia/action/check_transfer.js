/****
 * Check Nickname trong phòng xem tồn tại không.
 */

const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");

module.exports = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       if (UTIL.checkMissingKey(data, "nickname")) return;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code])
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOMS[data.room_code].is_locked) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng chơi đã được đóng!",
                            },
                     }),
              );
       }

       if (!!ROOMS[data.room_code].is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       const ROOM = ROOMS[data.room_code];
       if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) return;

       if (ROOM.owner.info && socket.UID != ROOM.owner.info.id)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "notify",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn không phải chủ phòng!",
                            },
                     }),
              );

       const userTarget = await AppUserModel.findOne({
              where: { nickname: data.nickname },
       });
       if (!userTarget)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.GAME, {
                            xocdia: { data: { check_transfer: false } },
                     }),
              );
       if (userTarget.id == socket.UID)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.GAME, {
                            xocdia: { data: { check_transfer: false } },
                     }),
              );
       const userTargetInRoom = await GameXocdiaPrivateRoomUserModel.findOne({
              where: { room_code: ROOM.roomCode, uid: userTarget.id },
       });
       if (!userTargetInRoom)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.GAME, {
                            xocdia: { data: { check_transfer: false } },
                     }),
              );
       return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.GAME, {
                     xocdia: { data: { check_transfer: true } },
              }),
       );
};
