module.exports = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code"))
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Data Post Invalid!",
                            },
                     }),
              );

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

       // console.log(ROOM);
       GameUtils.addAdmin(ROOM, socket);

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            join: {
                                   join: true,
                                   room_code: ROOM.roomCode,
                            },
                     }),
              ),
       );
};
