const CaptchaController = require("./action/Captcha");
const AuthController = require("./action/Authentication");
const PostDataController = require("./action/PostData");
const GameState = require("./action/GameState");
const AuthService = require("@Services/http/app/auth.service");

// Thời gian gửi ping mỗi 30 giây
const PING_INTERVAL = 10000; // 10 giây
const PONG_TIMEOUT = 20000; // 30 giây

const EventSocket = {
       initSocketParameter: (socket) => {
              socket.id = UTIL.getUniqueID();
              socket.auth = false;
              socket.UID = null;
              socket.account_type = null;
              socket.captcha = null;
              socket.lastConnectTime = OS_TIME();
              socket.connType = "game";
              socket.GAME_CODE = null;
              socket.ROOM_CODE = null;
              socket.red = (data) => {
                     try {
                            socket.readyState == 1 && socket.send(JSON.stringify(data));
                     } catch (err) {}
              };
              // console.log("Client Application Conn: " + socket.id);

              socket.pongReceived = true;
              socket.pingInterval = setInterval(() => {
                     if (socket.readyState === 1) {
                            socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.PING, {
                                          server_time: OS_TIME(),
                                   }),
                            );
                            socket.pongReceived = false;
                     }
              }, PING_INTERVAL);
              socket.pongTimeout = setInterval(() => {
                     if (!socket.pongReceived) {
                            socket.close();
                            console.log(`[${socket.UID}:${socket.username}] disconnected by timeout PingCheck!`);
                            clearInterval(socket.pingInterval);
                     }
                     socket.pongReceived = false;
              }, PONG_TIMEOUT);

              // Init config site
              GameState.initConfig(socket);
       },
       onMessage: async (message, socket) => {
              try {
                     message = JSON.parse(message) || {};

                     if (message.event && message.data) {
                            if (message.event == SOCKET_EVENT.PONG) socket.pongReceived = true;
                            if (message.event == SOCKET_EVENT.CAPTCHA) CaptchaController.onData(socket, message.data);
                            if (!socket.auth && message.event == SOCKET_EVENT.AUTHENTICATION)
                                   AuthController.onData(socket, message.data);
                            if (!!socket.auth) PostDataController.onData(socket, message);
                     } else {
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Data Post Invalid!",
                                          },
                                   }),
                            );
                     }
              } catch (e) {
                     console.log(e);
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: e.message,
                                   },
                            }),
                     );
              }
       },
       onClose: async (data, socket) => {
              if (socket.GAME_CODE && socket.ROOM_CODE) {
                     if (!GAMES[socket.GAME_CODE]) return;
                     if (!GAMES[socket.GAME_CODE].ROOMS[socket.ROOM_CODE]) return;
                     const GAME = GAMES[socket.GAME_CODE];
                     const ROOM = GAME.ROOMS[socket.ROOM_CODE];

                     if (ROOM.players[socket.UID] === socket) {
                            delete ROOM.players[socket.UID];
                            console.log(
                                   `❌ ${socket.GAME_CODE}_ROOM:${socket.ROOM_CODE} [${socket.UID}:${socket.username}] disconnected and removed`,
                            );
                     }
              }

              // GameState.leaveGame(socket);
              AuthService.SaveOnlineStatus(socket.UID, false);

              socket.auth = false;
              if (socket.UID !== null) {
                     MAIN_SOCKET.UTIL.removeFromListOnline(socket, MAIN_SOCKET.admins);
                     // AuthController.removeGameState(socket);
                     if (socket) delete socket;
              }
              clearInterval(socket.pingInterval); // Dừng gửi ping khi client ngắt kết nối
              clearInterval(socket.pongTimeout); // Dừng kiểm tra timeout
       },
};

module.exports = (socketClient) => {
       // EventSocket.checkDumpConnection();

       /**** create all custom function to user and main socket ****/
       EventSocket.initSocketParameter(socketClient);

       /**** handle when user send messages ****/
       socketClient.on("message", (message) => EventSocket.onMessage(message, socketClient));

       /**** handle when user close socket connect ****/
       socketClient.on("close", (message) => EventSocket.onClose(message, socketClient));

       socketClient.on("error", (message) => EventSocket.onClose(message, socketClient));
};
