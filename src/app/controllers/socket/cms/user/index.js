const AuthService = require("@Services/http/cms/auth.service");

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

module.exports = {
       onData: (socket, data) => {
              if (void 0 !== data.get_info) getInfoUser(socket);
              if (void 0 !== data.update_ip) updateIP(socket, data.update_ip);
       },
};
