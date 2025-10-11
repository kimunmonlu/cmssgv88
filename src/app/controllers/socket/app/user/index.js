const AuthService = require("@Services/http/app/auth.service");

const updateScene = (socket, scene) => {
       socket.scene = SCENE_ENUM[scene.toUpperCase()] || SCENE_ENUM.LOBBY;
};

const getInfoUser = async (socket) => {
       if (!socket.UID) return;
       let user = await AuthService.GetUserInfo(socket.UID);
       if (!user) return;
       return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                     user: user.data,
              }),
       );
};

const updateIP = (socket, ip = null) => {
       if (!socket.UID) return;
       AuthService.UpdateUserIP(socket.UID, ip);
};

const updateNickname = (socket, nickname = null) => {
       if (!socket.UID) return;

       nickname = "" + nickname + "";
       const az09 = new RegExp("^[a-zA-Z0-9]+$");
       const testName = az09.test(nickname);

       if (nickname.length < 5 || nickname.length > 14)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Độ dài từ 5 đến 14 ký tự!",
                            },
                     }),
              );

       if (!testName)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Tên không chứa ký tự đặc biệt!",
                            },
                     }),
              );

       if (!isNaN(nickname.charAt(0)))
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Tên không được bắt đầu bằng số!",
                            },
                     }),
              );

       nickname = nickname.toLowerCase();
       AuthService.UpdateUserNickname(socket, nickname);
};

const updateAvatar = (socket, avatar = null) => {
       if (!socket.UID) return;
       AuthService.UpdateUserAvatar(socket, avatar);
};

module.exports = {
       onData: (socket, data) => {
              if (void 0 !== data.set_nickname) updateNickname(socket, data.set_nickname);
              if (void 0 !== data.set_avatar) updateAvatar(socket, data.set_avatar);
              if (void 0 !== data.scene) updateScene(socket, data.scene);
              if (void 0 !== data.get_info) getInfoUser(socket);
              if (void 0 !== data.update_ip) updateIP(socket, data.update_ip);
       },
};
