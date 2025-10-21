const { CmsUserModel } = require("@Models/cms/user/user.model");
const AuthService = require("@Services/http/cms/auth.service");
// const GameState = require('./GameState');

module.exports = {
       DisconnectOtherDevice: async (UID, isLogout=false) => {
              Object.values(MAIN_SOCKET.admins).forEach((member) => {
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
                                                 isLogout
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

                            // GameState.leaveGame(member);
                            member.auth = false;
                            if (member) delete member;

                            clearInterval(member.pingInterval); // Dừng gửi ping khi client ngắt kết nối
                            clearInterval(member.pongTimeout); // Dừng kiểm tra timeout
                     }
              });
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
                     key: `authentication:cms:auth_token`,
                     action: `${data.access_token}`,
                     time: 3,
              };
              const allowed = await REDIS.checkSpam(spamAction.key, spamAction.action, spamAction.time);
              // if (!allowed) return socket.red(RESP_DATA.SUCCESS(null, "Detected Spam Auth!", 500));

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
              const isLogout=user.role===CmsUserModel.ROLE_ENUM.SUPER_ADMIN
              // ngắt kết nối các thiết bị khác
              module.exports.DisconnectOtherDevice(user.id,isLogout);

              setTimeout(() => {
                     socket.auth = true;
                     socket.UID = user.id;
                     socket.account_type = user.account_type;
                     socket.username = user.username;
                     socket.name = user.name;
                     socket.info = user;
                     socket.lastConnectTime = OS_TIME();
                     socket.scene = SCENE_ENUM.LOBBY;

                     // thêm vào danh sách online
                     MAIN_SOCKET.UTIL.addToListOnline(socket, MAIN_SOCKET.admins);
                     AuthService.SaveOnlineStatus(socket.UID, true);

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
