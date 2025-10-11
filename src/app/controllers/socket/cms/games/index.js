const Xocdia = require("./xocdia");
const Sicbo = require("./sicbo");

module.exports = {
       onData: (socket, data) => {
              if (void 0 != data.xocdia) Xocdia.onData(socket, data.xocdia);
              if (void 0 != data.sicbo) Sicbo.onData(socket, data.sicbo);
              // if (data.event == SOCKET_EVENT.GAME) Game.onData(socket, data.data);
              // if (data.event == SOCKET_EVENT.USER) User.onData(socket, data.data);
       },
};
