const AuthService = require("@Services/http/app/auth.service");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
const { GameSicboUserModel } = require("@Models/game/sicbo/sicbo_user.model");
const GameState = require("./GameState");

module.exports = {
       InitProfileGame: async (socket) => {
              /***
               * tạo tài khoản mỗi trò chơi ở đây
               */
              // uid	username	is_bot	total_bet	total_win	total_win_log	total_lose	total_refurn	createdAt	updatedAt	deletedAt	total_dealer_tip

              await GameXocdiaUserModel.findOrCreate({
                     where: { uid: socket.UID },
                     defaults: {
                            uid: socket.UID,
                            username: socket.username,
                     },
              });

              await GameSicboUserModel.findOrCreate({
                     where: { uid: socket.UID },
                     defaults: {
                            uid: socket.UID,
                            username: socket.username,
                     },
              });
       },
       DisconnectOtherDevice: async (UID) => {
              Object.values(MAIN_SOCKET.users).forEach((member) => {
                     // phát hiện đang có người online cùng acc này
                     if (member.UID == UID) {
                            member.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.AUTHENTICATION, {
                                          auth_dumplicate: true,
                                   }),
                            );
                            member.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Có người khác đăng nhập vào tài khoản của bạn!",
                                                 time: 10,
                                          },
                                   }),
                            );
                            member.close();

                            // xóa khỏi danh sách online
                            MAIN_SOCKET.UTIL.removeFromListOnline(member, MAIN_SOCKET.users);

                            if (member.GAME_CODE !== null && member.ROOM_CODE !== null) {
                                   const GAME = GAMES[member.GAME_CODE];
                                   const ROOM = GAME.ROOMS[member.ROOM_CODE];

                                   if (ROOM.players[String(member.UID)] === member) {
                                          delete ROOM.players[String(member.UID)];
                                          console.log(
                                                 `❌ ${member.GAME_CODE}_ROOM:${member.ROOM_CODE} [${member.UID}:${member.username}] disconnected and removed by dumplicate login!`,
                                          );
                                   }
                            }

                            GameState.leaveGame(member);
                            member.auth = false;
                            if (member) delete member;

                            clearInterval(member.pingInterval); // Dừng gửi ping khi client ngắt kết nối
                            clearInterval(member.pongTimeout); // Dừng kiểm tra timeout
                     }
              });
       },
       PushCmsLogin: async (socket) => {
              MAIN_SOCKET.UTIL.broadcast(
                     MAIN_SOCKET.admins,
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "new_login",
                            notify_data: {
                                   user: socket.info,
                            },
                     }),
              );
       },
       AuthenWithToken: async (socket, data) => {
              if (!data.access_token)
                     return socket.red({
                            event: SOCKET_EVENT.AUTHENTICATION,
                            data: {
                                   status: false,
                                   message: "Dữ liệu không hợp lệ!",
                            },
                     });

              // ngăn spam reconnect auth socket
              const spamAction = {
                     key: `authentication:user:auth_token`,
                     action: `${data.access_token}`,
                     time: 3,
              };
              const allowed = await REDIS.checkSpam(spamAction.key, spamAction.action, spamAction.time);
              if (!allowed) return socket.red(RESP_DATA.SUCCESS(null, "Detected Spam Auth!", 500));

              const AuthToken = await AuthService.CheckToken(data.access_token);
              if (AuthToken.error_code !== 0)
                     return socket.red(
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.AUTHENTICATION,
                                   {
                                          status: false,
                                          message: AuthToken.error_message,
                                   },
                                   AuthToken.error_message,
                            ),
                     );
              const user = AuthToken.data;

              // ngắt kết nối các thiết bị khác
              module.exports.DisconnectOtherDevice(user.id);

              setTimeout(() => {
                     socket.auth = true;
                     socket.UID = user.id;
                     socket.account_type = user.account_type;
                     socket.username = user.username;
                     socket.nickname = user.nickname;
                     socket.name = user.name;
                     socket.info = user;
                     socket.lastConnectTime = OS_TIME();
                     socket.scene = SCENE_ENUM.LOBBY;

                     // thêm vào danh sách online
                     MAIN_SOCKET.UTIL.addToListOnline(socket, MAIN_SOCKET.users);
                     AuthService.SaveOnlineStatus(socket.UID, true);
                     module.exports.PushCmsLogin(socket);

                     /*** Create Profile Game */
                     module.exports.InitProfileGame(socket);

                     /*** Create State */
                     //                 await AuthController.CreateGameUser(auth.user);
                     //                 // AuthController.GameState(socket);

                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.AUTHENTICATION, {
                                   status: true,
                                   authentication: true,
                                   user: socket.info,
                            }),
                     );
              }, 200);
       },
       AuthenWithAccount: async (socket, data) => {
              // Luồng đăng nhập ở bên REST API
       },
       onData: async (socket, data) => {
              if (void 0 !== data.type && data.type == "token") module.exports.AuthenWithToken(socket, data);
              if (void 0 !== data.type && data.type == "account") module.exports.AuthenWithAccount(socket, data);
       },
};
