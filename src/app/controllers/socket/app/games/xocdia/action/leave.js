const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = (socket) => {
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;

       if (socket.GAME_CODE === null && socket.ROOM_CODE === null)
              return socket.red(
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(null, {
                                   leave: {
                                          leave: true,
                                   },
                            }),
                     ),
              );

       if (socket.GAME_CODE !== null && socket.ROOM_CODE !== null) {
              const ROOM = GAME.ROOMS[socket.ROOM_CODE];
              if (!ROOM)
                     return socket.red(
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(null, {
                                          leave: {
                                                 leave: true,
                                          },
                                   }),
                            ),
                     );

              if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     socket.GAME_CODE = null;
                     let currentRoom = socket.ROOM_CODE;
                     socket.ROOM_CODE = null;
                     GameUtils.removePlayerInAllRoom(GAME.ROOMS, socket);

                     return socket.red(
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(currentRoom, {
                                          leave: {
                                                 leave: true,
                                                 room: currentRoom,
                                          },
                                   }),
                            ),
                     );
              }

              if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     // nếu phòng đã kết thúc hoặc chủ phòng đã thoát thì cho thoát phòng luôn
                     if (ROOM.is_ended) {
                            socket.GAME_CODE = null;
                            let currentRoom = socket.ROOM_CODE;
                            socket.ROOM_CODE = null;
                            GameUtils.removePlayerInAllRoom(GAME.ROOMS, socket);

                            return socket.red(
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(currentRoom, {
                                                 leave: {
                                                        leave: true,
                                                        room: currentRoom,
                                                 },
                                          }),
                                   ),
                            );
                     }

                     // nếu phòng chưa kết thúc thì giữ người chơi vẫn ở trong phòng tới hết phiên
                     if (!ROOM.is_ended) {
                            // nếu người thoát là chủ phòng
                            if (ROOM.owner.info !== null && socket.UID === ROOM.owner.info.id) {
                                   ROOM.is_owner_leave = true; // đánh dấu chủ phòng đã thoát

                                   // gửi thông báo tới tất cả người trong phòng
                                   Object.values(ROOM.players).forEach((socketConn) => {
                                          if (
                                                 socketConn &&
                                                 socketConn.readyState === 1 &&
                                                 typeof socketConn.red === "function"
                                          ) {
                                                 if (
                                                        socketConn.account_type !=
                                                               AppUserModel.ACCOUNT_TYPE_ENUM.DEALER &&
                                                        socketConn.UID !== socket.UID
                                                 ) {
                                                        socketConn.red(
                                                               SOCKET_RESP_DATA(
                                                                      SOCKET_EVENT.GAME,
                                                                      GameUtils.RESP_DATA(ROOM.roomCode, {
                                                                             owner_leave: true,
                                                                      }),
                                                               ),
                                                        );
                                                 }
                                          }
                                   });

                                   // gửi thông báo cho người chơi
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "info",
                                                        message: "Bạn sẽ thoát phòng sau khi kết thúc phiên!",
                                                        time: 3,
                                                 },
                                          }),
                                   );
                            }

                            // nếu người thoát không phải chủ phòng
                            if (ROOM.owner.info !== null && socket.UID !== ROOM.owner.info.id) {
                                   if (!ROOM.listPrepLeaveRoom.includes(socket.nickname))
                                          ROOM.listPrepLeaveRoom.push(socket.nickname);
                                   // gửi thông báo cho người chơi
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "xocdia",
                                                 notify_data: {
                                                        type: "info",
                                                        message: "Bạn sẽ thoát phòng sau khi kết thúc phiên!",
                                                        time: 3,
                                                 },
                                          }),
                                   );
                            }
                     }
              }
       }
};
