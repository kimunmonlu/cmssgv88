const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const GameXocdiaUserService = require("@Services/game/xocdia/user.service");

module.exports = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;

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

       const ROOM = ROOMS[data.room_code];

       let balance = await GameXocdiaUserService.GetUserRoomBalance(ROOM, socket.UID);

       let currentContractor = null;
       if (ROOM.contractor.info) {
              currentContractor = {
                     username: ROOM.contractor.info.username,
                     nickname: ROOM.contractor.info.nickname,
                     balance: ROOM.contractor.info.balance,
              };
       }

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            user: {
                                   room_code: ROOM.roomCode,
                                   balance,
                            },
                            contractor: {
                                   user: currentContractor,
                            },
                            room_code: ROOM.roomCode,
                     }),
              ),
       );
};
