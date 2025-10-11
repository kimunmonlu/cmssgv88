const DelearJoinRoom = require("../dealer/join_room");
const DelearLeaveRoom = require("../dealer/leave_room");
const DelearMachineSignal = require("./machine_signal");

// Thời gian gửi ping mỗi 30 giây
const PING_INTERVAL = 60000; // 30 giây
const PONG_TIMEOUT = 300000; // 10 giây

module.exports = (ws, req) => {
       // console.log(MAIN_SOCKET.clients);
       ws.id = UTIL.getUniqueID();
       ws.dealer_info = null;
       ws.connType = "dealer";
       ws.GAME_CODE = null;
       ws.ROOM_CODE = null;
       ws.red = (data) => {
              ws.send(JSON.stringify(data));
       };

       ws.pongReceived = true;
       ws.pingInterval = setInterval(() => {
              if (ws.readyState === 1) {
                     ws.red(
                            RESP_DATA.SUCCESS(
                                   {
                                          ping: { server_time: OS_TIME() },
                                   },
                                   "Server Ping!",
                                   200,
                            ),
                     );

                     ws.pongReceived = false;
              }
       }, PING_INTERVAL);
       ws.pongTimeout = setInterval(() => {
              if (!ws.pongReceived) {
                     ws.close();
                     console.log(`Dealer Close: ${ws.id} disconnected by timeout PingCheck!`);
                     clearInterval(ws.pingInterval);
              }
              ws.pongReceived = false;
       }, PONG_TIMEOUT);

       // test reconnect
       // setTimeout(() => {
       //        ws.close();
       // }, 20000);

       ws.on("message", function (data) {
              let message;
              try {
                     message = JSON.parse(data);
              } catch (e) {
                     console.log(e.message);
                     return ws.red(RESP_DATA.ERROR(500, "Dữ liệu không hợp lệ!", data));
              }

              if (void 0 !== message.event && void 0 !== message.data) {
                     if (message.event == "pong") ws.pongReceived = true;
                     if (message.event == "set_dealer_info") {
                            ws.dealer_info = message.data;
                            console.log("\x1b[33m%s\x1b[0m", `Dealer Connected: ${ws.dealer_info?.username ? ws.dealer_info.username : "Unknown"}`);
                     };
                     if (message.event == "dealer_join_room") {
                            DelearJoinRoom(ws, message.data);
                            console.log("\x1b[33m%s\x1b[0m", `Dealer Join Room: ${ws.dealer_info?.username ? ws.dealer_info.username : "Unknown"} - ${message?.data?.game} - ${message?.data?.room_code}`);
                     };
                     if (message.event == "dealer_leave_room") {
                            DelearLeaveRoom(ws, message.data);
                            console.log("\x1b[33m%s\x1b[0m", `Dealer Leave Room: ${ws.dealer_info?.username ? ws.dealer_info.username : "Unknown"} - ${message?.data?.game} - ${message?.data?.room_code}`);
                     };
                     if (message.event == "dealer_machine_signal") {
                            DelearMachineSignal(ws, message.data);
                            // console.log("\x1b[33m%s\x1b[0m", `Dealer Machine Signal: ${ws.dealer_info?.username ? ws.dealer_info.username : "Unknown"} - ${message?.data?.game} - ${message?.data?.room_code}`);
                     };
              } else {
                     return ws.red(RESP_DATA.ERROR(500, "Dữ liệu không hợp lệ!", data));
              }
       });

       ws.on("close", function (data) {
              // remove dealer in room
              if (ws.GAME_CODE && ws.ROOM_CODE) {
                     if (!GAMES[ws.GAME_CODE]) return;
                     if (!GAMES[ws.GAME_CODE].ROOMS[ws.ROOM_CODE]) return;
                     const GAME = GAMES[ws.GAME_CODE];
                     const ROOM = GAME.ROOMS[ws.ROOM_CODE];

                     if (ROOM.dealer && ROOM.dealer.ws) {
                            ROOM.dealer.ws = null;
                     }
              }

              console.log("Dealer Close: " + ws.id);

              clearInterval(ws.pingInterval); // Dừng gửi ping khi client ngắt kết nối
              clearInterval(ws.pongTimeout); // Dừng kiểm tra timeout

              // MAIN_SOCKET.users = MAIN_SOCKET.users.filter((check) => {
              //     return check.id != ws.id
              // });
              // console.log(MAIN_SOCKET.users)
       });

       ws.on("error", function (error) {
              console.log("WebSocket error:", error);
       });
};
