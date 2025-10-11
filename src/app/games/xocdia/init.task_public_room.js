/***
 * LOGIC CHO PHÒNG PUBLIC (phòng này có bot)
 */

const _ = require("lodash");
const { AppUserModel } = require("@Models/app/user/user.model");
const GameBetOrderService = require("@Services/game/xocdia/bet_order.service");
const GameRefurnService = require("@Services/game/xocdia/refurn.service");
const GamePaymentService = require("@Services/game/xocdia/payment.service");
const GameLogProfitService = require("@Services/game/xocdia/log_profit.service");
const GameContractorService = require("@Services/game/xocdia/contractor.service");
const GameUtils = GAMES.XOCDIA.UTIL;

module.exports = async (ROOM) => {
       // Thêm thông tin vào room.
       ROOM.timeRoomExpire = ROOM.timeExpire;

       let timeTaskNormal = ROOM.timeNormalBet;
       let timeTaskBig = ROOM.timeBigBet;

       // store interval task
       ROOM.taskCountTimeRoomExpire;
       ROOM.taskNormalBetInterval;
       ROOM.taskBigBetInterval;

       let botBetProb = { even: 50, odd: 50 }; // xác suất ban đầu cược vào bên nào
       ROOM.botBetProb = _.cloneDeep(botBetProb);

       ROOM.setProbBotBet = function (ssFlatLength = 3, percChange = 10) {
              // kiểm tra xem 3 phiên liên tiếp có kết quả giống nhau hay không
              const isFlatResult = GameUtils.checkLastNSessionsIsFlat(ROOM.listResultSession, ssFlatLength);

              if (isFlatResult) {
                     const lastWinResult = ROOM.listResultSession[ROOM.listResultSession.length - 1];
                     const doorUp = lastWinResult ? "odd" : "even"; // Nếu kết quả là chẵn (true), chọn "lẻ", nếu lẻ (false) chọn "chẵn"
                     const doorDown = lastWinResult ? "even" : "odd"; // Ngược lại, nếu kết quả là chẵn (true), chọn "chẵn", nếu lẻ (false) chọn "lẻ"
                     // Tăng xác suất cho cửa thắng
                     ROOM.botBetProb[doorUp] = GameUtils.changeNumberByPercent(
                            ROOM.botBetProb[doorUp],
                            percChange,
                            true,
                     );
                     // Giảm xác suất cho cửa thua
                     ROOM.botBetProb[doorDown] = GameUtils.changeNumberByPercent(
                            ROOM.botBetProb[doorDown],
                            percChange,
                            false,
                     );
                     // Đảm bảo rằng xác suất không vượt qua giới hạn 0% - 100%
                     ROOM.botBetProb[doorUp] = Math.min(Math.max(ROOM.botBetProb[doorUp], 0), 100);
                     ROOM.botBetProb[doorDown] = Math.min(Math.max(ROOM.botBetProb[doorDown], 0), 100);
              } else {
                     // nếu không bệt thì set lại xác suất cược ban đầu
                     ROOM.botBetProb = _.cloneDeep(botBetProb);
              }
       };

       ROOM.startTaskNormalBet = function () {
              ROOM.is_started = true;
              timeTaskNormal = ROOM.timeNormalBet;

              // set lại xắc xuất cược cho bot
              ROOM.setProbBotBet();

              // bắt đầu
              ROOM.state = ROOM.STATE_ENUM.START_NORMAL_BET;

              // gửi lệnh bắt đầu tới tất cả người trong phòng
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   state: ROOM.state,
                                   session: ROOM.session,
                                   new_game: true,
                            }),
                     ),
              );
              // gửi lệnh bắt đầu tới tất cả người trong phòng
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.admins,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   state: ROOM.state,
                                   session: ROOM.session,
                                   new_game: true,
                            }),
                     ),
              );
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "info",
                                   message: "Bắt đầu đặt cược!",
                            },
                     }),
              );

              ROOM.taskNormalBetInterval = setInterval(async () => {
                     ROOM.currentTime = timeTaskNormal;
                     timeTaskNormal--;

                     if (ROOM.dealer.ws !== null) {
                            ROOM.dealer.ws.red(
                                   RESP_DATA.SUCCESS(
                                          {
                                                 state: ROOM.state,
                                                 time: ROOM.currentTime,
                                          },
                                          "Room Data!",
                                          200,
                                   ),
                            );
                     }

                     if (timeTaskNormal < 0) {
                            clearInterval(ROOM.taskNormalBetInterval);
                            timeTaskNormal = ROOM.timeNormalBet;
                            ROOM.currentTime = 0;
                            // console.log(`Phòng ${ROOM.roomCode}: Đếm ngược cược nhỏ kết thúc!`);

                            // cân bằng tiền cửa thường
                            ROOM.state = ROOM.STATE_ENUM.REFURN_BET;
                            // cân cửa
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.players,
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "xocdia",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Cân cửa và hoàn tiền!",
                                                 time: 300,
                                          },
                                   }),
                            );

                            await ROOM.equalsNormalBet();

                            // gửi lệnh đã cân cửa
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.players,
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 time_remain: ROOM.currentTime,
                                                 bet_data: {
                                                        bet_door_amount: ROOM.betDoorAmount,
                                                        bet_door_player: ROOM.betPlayerCount,
                                                 },
                                                 call_update: true,
                                          }),
                                   ),
                            );
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.admins,
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 state: ROOM.state,
                                                 time_remain: ROOM.currentTime,
                                                 bet_data: {
                                                        bet_door_amount: ROOM.betDoorAmount,
                                                        bet_door_player: ROOM.betPlayerCount,
                                                 },
                                          }),
                                   ),
                            );

                            ROOM.state = ROOM.STATE_ENUM.STOP_BET_NORMAL;
                            // Bắt đầu ván chơi lớn
                            // ROOM.startTaskBigBet();
                     } else {
                            // Gọi bot
                            ROOM.botNormalBet();
                     }

                     // gửi lệnh thời gian
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          time_remain: ROOM.currentTime,
                                          bet_data: {
                                                 bet_door_amount: ROOM.betDoorAmount,
                                                 bet_door_player: ROOM.betPlayerCount,
                                          },
                                   }),
                            ),
                     );
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.admins,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          time_remain: ROOM.currentTime,
                                          bet_data: {
                                                 bet_door_amount: ROOM.betDoorAmount,
                                                 bet_door_player: ROOM.betPlayerCount,
                                                 bet_real: ROOM.listBetShow,
                                          },
                                   }),
                            ),
                     );

                     // console.log(ROOM.currentTime);
              }, 1000);
       };

       ROOM.startTaskBigBet = function () {

              timeTaskBig = ROOM.timeBigBet;

              ROOM.state = ROOM.STATE_ENUM.START_BIG_BET;


              // gửi lệnh bắt đầu tới tất cả người trong phòng
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   state: ROOM.state,
                                   session: ROOM.session,
                                   new_game: false,
                            }),
                     ),
              );
              // gửi lệnh bắt đầu tới tất cả người trong phòng
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.admins,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   state: ROOM.state,
                                   session: ROOM.session,
                                   new_game: false,
                            }),
                     ),
              );

              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "xocdia",
                            notify_data: {
                                   type: "info",
                                   message: "Mời cược ô kết!",
                            },
                     }),
              );

              ROOM.taskBigBetInterval = setInterval(async () => {
                     ROOM.currentTime = timeTaskBig;
                     timeTaskBig--;
                     // console.log(`Phòng ${roomCode}: Còn ${timeTaskBig} giây.`);

                     if (ROOM.dealer.ws !== null) {
                            ROOM.dealer.ws.red(
                                   RESP_DATA.SUCCESS(
                                          {
                                                 state: ROOM.state,
                                                 time: ROOM.currentTime,
                                          },
                                          "Room Data!",
                                          200,
                                   ),
                            );
                     }

                     if (timeTaskBig < 0) {
                            clearInterval(ROOM.taskBigBetInterval);
                            timeTaskBig = ROOM.timeBigBet;
                            ROOM.currentTime = 0;
                            // console.log(`Phòng ${ROOM.roomCode}: Đếm ngược cược lớn kết thúc!`);
                            // cân bằng tiền cửa thường
                            ROOM.state = ROOM.STATE_ENUM.REFURN_BET;

                            // cân cửa
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.players,
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "xocdia",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Cân cửa và hoàn tiền!",
                                          },
                                   }),
                            );

                            await ROOM.equalsBigBet();

                            // gửi lệnh đã cân cửa
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.players,
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 time_remain: ROOM.currentTime,
                                                 bet_data: {
                                                        bet_door_amount: ROOM.betDoorAmount,
                                                        bet_door_player: ROOM.betPlayerCount,
                                                 },
                                                 call_update: true,
                                          }),
                                   ),
                            );
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.admins,
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 state: ROOM.state,
                                                 time_remain: ROOM.currentTime,
                                                 bet_data: {
                                                        bet_door_amount: ROOM.betDoorAmount,
                                                        bet_door_player: ROOM.betPlayerCount,
                                                 },
                                          }),
                                   ),
                            );

                            ROOM.state = ROOM.STATE_ENUM.STOP_BET_BIG;
                            // dừng cược
                            await ROOM.stopBet();
                     } else {
                            // Gọi bot
                            // bot ko đặt ở cửa này
                            // ROOM.botBigBet();
                     }

                     // gửi lệnh thời gian
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.players,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          time_remain: ROOM.currentTime,
                                          bet_data: {
                                                 bet_door_amount: ROOM.betDoorAmount,
                                                 bet_door_player: ROOM.betPlayerCount,
                                          },
                                   }),
                            ),
                     );
                     MAIN_SOCKET.UTIL.broadcast(
                            ROOM.admins,
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          time_remain: ROOM.currentTime,
                                          bet_data: {
                                                 bet_door_amount: ROOM.betDoorAmount,
                                                 bet_door_player: ROOM.betPlayerCount,
                                                 bet_real: ROOM.listBetShow,
                                          },
                                   }),
                            ),
                     );

                     // console.log(ROOM.currentTime);
              }, 1000);
       };

       ROOM.stopBet = async function () {
              if (ROOM.dealer.ws !== null) {
                     ROOM.dealer.ws.red(
                            RESP_DATA.SUCCESS(
                                   {
                                          state: ROOM.state,
                                          time: ROOM.currentTime,
                                   },
                                   "Room Data!",
                                   200,
                            ),
                     );
              }

              // thêm bản ghi đặt cược vào database
              const listBetImport = GameUtils.sortArrByTimeAsc([
                     ...ROOM.listBetEquals.even,
                     ...ROOM.listBetEquals.even_low,
                     ...ROOM.listBetEquals.even_high,
                     ...ROOM.listBetEquals.odd,
                     ...ROOM.listBetEquals.odd_low,
                     ...ROOM.listBetEquals.odd_high,
                     ...ROOM.listBetEquals.red3,
                     ...ROOM.listBetEquals.red4,
                     ...ROOM.listBetEquals.white3,
                     ...ROOM.listBetEquals.white4,
              ]);

              const importBet = GameBetOrderService.ImportBetOrder(ROOM.roomCode, ROOM.session, listBetImport);

              ROOM.listBet = []; // reset danh sách các bản ghi cược hiện tại
              ROOM.listBetEquals = {
                     even: [],
                     even_low: [],
                     even_high: [],
                     odd: [],
                     odd_low: [],
                     odd_high: [],
                     red3: [],
                     red4: [],
                     white3: [],
                     white4: [],
              }; // reset danh sách các bản ghi cần xử lý

              ROOM.waitResult();
       };

       ROOM.waitResult = function () {
              ROOM.state = ROOM.STATE_ENUM.WAIT_RESULT;
              if (ROOM.dealer.ws !== null) {
                     ROOM.dealer.ws.red(
                            RESP_DATA.SUCCESS(
                                   {
                                          state: ROOM.state,
                                          time: ROOM.currentTime,
                                   },
                                   "Room Data!",
                                   200,
                            ),
                     );
              }

              // gửi lệnh hiển thị bảng show kết quả máy chọn phím cho dealer đang xem

              Object.values(ROOM.players).forEach((socket) => {
                     if (
                            socket &&
                            socket.readyState === 1 &&
                            typeof socket.red === "function" &&
                            socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER
                     ) {
                            socket.red(
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 state: ROOM.state,
                                                 dealer: {
                                                        show_confirm_result: true,
                                                 },
                                          }),
                                   ),
                            );
                     }
              });
       };

       ROOM.finishGame = async function (session) {
              // gửi lệnh tăt hiển thị bảng show kết quả máy chọn phím cho dealer đang xem

              Object.values(ROOM.players).forEach((socket) => {
                     if (
                            socket &&
                            socket.readyState === 1 &&
                            typeof socket.red === "function" &&
                            socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER
                     ) {
                            socket.red(
                                   SOCKET_RESP_DATA(
                                          SOCKET_EVENT.GAME,
                                          GameUtils.RESP_DATA(ROOM.roomCode, {
                                                 state: ROOM.state,
                                                 dealer: {
                                                        show_confirm_result: false,
                                                 },
                                          }),
                                   ),
                            );
                     }
              });

              ROOM.state = ROOM.STATE_ENUM.FINISH;
              const payment = await GamePaymentService.PaymentSession(ROOM, session);

              // console.log(payment);

              // lưu log biến động số dư của nhà thầu vị nếu có
              if (payment.contractor !== null) {
                     const updateProfitContractorRoom = await GameLogProfitService.SaveProfitContractorRoom(
                            session,
                            payment.contractor,
                     );
              }

              // lưu log biến động số dư của chủ phòng nếu có
              if (payment.owner !== null) {
                     const updateProfitOwnerRoom = await GameLogProfitService.SaveProfitOwnerRoom(
                            session,
                            payment.owner,
                     );
              }

              // lưu log biến động số dư của dealer
              if (ROOM.dealer !== null) {
                     const updateProfitDealerRoom = await GameLogProfitService.SaveProfitDealerRoom(
                            session,
                            ROOM.dealer,
                     );
              }

              // Gửi Win Lose status đến người cược
              GamePaymentService.sendWinLoseStatus(ROOM, session);

              if (payment.contractor_report !== null) {
                     GameLogProfitService.sendContractorReport(ROOM, payment.contractor_report);
              }

              if (ROOM.dealer.ws !== null) {
                     ROOM.dealer.ws.red(
                            RESP_DATA.SUCCESS(
                                   {
                                          state: ROOM.state,
                                          time: ROOM.currentTime,
                                          finish: session.result,
                                   },
                                   "Room Data!",
                                   200,
                            ),
                     );
              }

              // gửi kết quả tới tất cả người trong phòng
              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.players,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   state: ROOM.state,
                                   session: session.session,
                                   finish: {
                                          session: session.session,
                                          results: session.result,
                                          door_win: GameUtils.getXocDiaWinningDoors(session.result),
                                   },
                            }),
                     ),
              );

              MAIN_SOCKET.UTIL.broadcast(
                     ROOM.admins,
                     SOCKET_RESP_DATA(
                            SOCKET_EVENT.GAME,
                            GameUtils.RESP_DATA(ROOM.roomCode, {
                                   state: ROOM.state,
                                   session: session.session,
                                   finish: {
                                          session: session.session,
                                          results: session.result,
                                          door_win: GameUtils.getXocDiaWinningDoors(session.result),
                                   },
                            }),
                     ),
              );

              // Gửi bảo biểu tới chủ phòng
              GameLogProfitService.sendOwnerTipDealerNotifyReport(ROOM);
       };

       ROOM.startRoomExprireTime = function () {
              ROOM.taskCountTimeRoomExpire = setInterval(() => {
                     ROOM.timeRoomExpire--;

                     if (ROOM.timeRoomExpire <= 0) {
                            if (ROOM.state !== ROOM.STATE_ENUM.FINISH) {
                                   ROOM.timeRoomExpire += 1;
                            }
                            ROOM.is_expired = true;
                            clearInterval(ROOM.taskCountTimeRoomExpire);
                     }
              }, 1000);
       };

       /*** BOT VÀO TIỀN ***/
       ROOM.botNormalBet = function () {
              if (ROOM.bot.status && ROOM.LIST_BOT_NORMAL_BET.length) {
                     let i = 0;
                     let numbBotUse = (100 / 100) * ROOM.bot.botFregNumb; // sử dụng 100% trên tổng số bot đặt cược trên giây
                     for (i = 0; i < numbBotUse; i++) {
                            if (ROOM.currentTime > ROOM.bet.betStopTime) {
                                   let bot = ROOM.LIST_BOT_NORMAL_BET[i];
                                   if (!!bot) {
                                          const botCreateBet = GameUtils.botCreateNormalBet(ROOM, bot);
                                          ROOM.LIST_BOT_NORMAL_BET.splice(i, 1); // Xoá bot đã đặt tránh trùng lặp
                                   }
                                   bot = null;
                            }
                     }
              }
       };

       ROOM.botBigBet = function () {
              if (ROOM.bot.status && ROOM.LIST_BOT_BIG_BET.length) {
                     let i = 0;
                     let numbBotUse = (100 / 100) * ROOM.bot.botFregNumb; // sử dụng 20% trên tổng số bot đặt cược trên giây
                     for (i = 0; i < numbBotUse; i++) {
                            if (ROOM.currentTime > ROOM.bet.betStopTime) {
                                   let bot = ROOM.LIST_BOT_BIG_BET[i];
                                   if (!!bot) {
                                          const botCreateBet = GameUtils.botCreateBigBet(ROOM, bot);
                                          ROOM.LIST_BOT_BIG_BET.splice(i, 1); // Xoá bot đã đặt tránh trùng lặp
                                   }
                                   bot = null;
                            }
                     }
              }
       };

       /*** CÂN CỬA ***/
       ROOM.equalsNormalBet = async function () {
              const listEven = GameUtils.getBetByDoorName(ROOM.listBet, "even");
              const listOdd = GameUtils.getBetByDoorName(ROOM.listBet, "odd");
              const equals = GameUtils.equalsTwoDoor(listEven, listOdd);

              ROOM.listBetEquals.even = equals.even;
              ROOM.listBetEquals.odd = equals.odd;

              ROOM.listBetEquals.red3 = GameUtils.getBetByDoorName(ROOM.listBet, "red3");
              ROOM.listBetEquals.red4 = GameUtils.getBetByDoorName(ROOM.listBet, "red4");
              ROOM.listBetEquals.white3 = GameUtils.getBetByDoorName(ROOM.listBet, "white3");
              ROOM.listBetEquals.white4 = GameUtils.getBetByDoorName(ROOM.listBet, "white4");

              if (equals.chenhLech > 0) {
                     let doorRefurn = [];
                     if (equals.tongTienEven > equals.tongTienOdd) doorRefurn = ROOM.listBetEquals.even;
                     if (equals.tongTienOdd > equals.tongTienEven) doorRefurn = ROOM.listBetEquals.odd;
                     const refurnBet = await GameRefurnService.RefurnBet(ROOM, doorRefurn);
                     // gửi thông báo hoàn tiền tới client
                     // ....

                     refurnBet.map((dataRefurn) => {
                            if (MAIN_SOCKET.UTIL.isOnline(dataRefurn.id, ROOM.players)) {
                                   MAIN_SOCKET.UTIL.emitTo(
                                          dataRefurn.id,
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        refurn: dataRefurn,
                                                 }),
                                          ),
                                          ROOM.players,
                                   );
                            }
                     });
              }

              // sắp lại cho thông số 2 bên cân nhau :)))
              if (ROOM.betDoorAmount.even > ROOM.betDoorAmount.odd) {
                     ROOM.betDoorAmount.even = ROOM.betDoorAmount.odd;
              }
              if (ROOM.betDoorAmount.odd > ROOM.betDoorAmount.even) {
                     ROOM.betDoorAmount.odd = ROOM.betDoorAmount.even;
              }

              ROOM.listBet = []; // reset để chờ lượt cược ô kết

              // cập nhật danh sách cược chuẩn nhất
              GameUtils.updateListBetShow(
                     ROOM.listBetShow,
                     GameUtils.sortArrByTimeAsc([
                            ...ROOM.listBetEquals.even,
                            ...ROOM.listBetEquals.even_low,
                            ...ROOM.listBetEquals.even_high,
                            ...ROOM.listBetEquals.odd,
                            ...ROOM.listBetEquals.odd_low,
                            ...ROOM.listBetEquals.odd_high,
                            ...ROOM.listBetEquals.red3,
                            ...ROOM.listBetEquals.red4,
                            ...ROOM.listBetEquals.white3,
                            ...ROOM.listBetEquals.white4,
                     ]),
              );
       };

       ROOM.equalsBigBet = async function () {
              // cân bằng cửa ăn thấp
              const listEvenLow = GameUtils.getBetByDoorName(ROOM.listBet, "even_low");
              const listOddHigh = GameUtils.getBetByDoorName(ROOM.listBet, "odd_high");
              const equalsOne = GameUtils.equalsTwoDoor(listEvenLow, listOddHigh);

              ROOM.listBetEquals.even_low = equalsOne.even;
              ROOM.listBetEquals.odd_high = equalsOne.odd;

              if (equalsOne.chenhLech > 0) {
                     let doorRefurn = [];
                     if (equalsOne.tongTienEven > equalsOne.tongTienOdd) doorRefurn = ROOM.listBetEquals.even_low;
                     if (equalsOne.tongTienOdd > equalsOne.tongTienEven) doorRefurn = ROOM.listBetEquals.odd_high;
                     const refurnBet = await GameRefurnService.RefurnBet(ROOM, doorRefurn);
                     // gửi thông báo hoàn tiền tới client
                     // ....
                     refurnBet.map((dataRefurn) => {
                            if (MAIN_SOCKET.UTIL.isOnline(dataRefurn.id, ROOM.players)) {
                                   MAIN_SOCKET.UTIL.emitTo(
                                          dataRefurn.id,
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        refurn: dataRefurn,
                                                 }),
                                          ),
                                          ROOM.players,
                                   );
                            }
                     });
              }

              // sắp lại cho thông số 2 bên cân nhau :)))
              if (ROOM.betDoorAmount.even_low > ROOM.betDoorAmount.odd_high) {
                     ROOM.betDoorAmount.even_low = ROOM.betDoorAmount.odd_high;
              }
              if (ROOM.betDoorAmount.odd_high > ROOM.betDoorAmount.even_low) {
                     ROOM.betDoorAmount.odd_high = ROOM.betDoorAmount.even_low;
              }

              // cân bằng cửa ăn cao
              const listEvenHigh = GameUtils.getBetByDoorName(ROOM.listBet, "even_high");
              const listOddLow = GameUtils.getBetByDoorName(ROOM.listBet, "odd_low");
              const equalsTwo = GameUtils.equalsTwoDoor(listEvenHigh, listOddLow);

              ROOM.listBetEquals.even_high = equalsTwo.even;
              ROOM.listBetEquals.odd_low = equalsTwo.odd;

              if (equalsTwo.chenhLech > 0) {
                     let doorRefurn = [];
                     if (equalsTwo.tongTienEven > equalsTwo.tongTienOdd) doorRefurn = ROOM.listBetEquals.even_high;
                     if (equalsTwo.tongTienOdd > equalsTwo.tongTienEven) doorRefurn = ROOM.listBetEquals.odd_low;
                     const refurnBet = await GameRefurnService.RefurnBet(ROOM, doorRefurn);
                     // gửi thông báo hoàn tiền tới client
                     // ....

                     refurnBet.map((dataRefurn) => {
                            if (MAIN_SOCKET.UTIL.isOnline(dataRefurn.id, ROOM.players)) {
                                   MAIN_SOCKET.UTIL.emitTo(
                                          dataRefurn.id,
                                          SOCKET_RESP_DATA(
                                                 SOCKET_EVENT.GAME,
                                                 GameUtils.RESP_DATA(ROOM.roomCode, {
                                                        refurn: dataRefurn,
                                                 }),
                                          ),
                                          ROOM.players,
                                   );
                            }
                     });
              }

              // sắp lại cho thông số 2 bên cân nhau :)))
              if (ROOM.betDoorAmount.even_high > ROOM.betDoorAmount.odd_low) {
                     ROOM.betDoorAmount.even_high = ROOM.betDoorAmount.odd_low;
              }
              if (ROOM.betDoorAmount.odd_low > ROOM.betDoorAmount.even_high) {
                     ROOM.betDoorAmount.odd_low = ROOM.betDoorAmount.even_high;
              }

              ROOM.listBetEquals.red3.push(...GameUtils.getBetByDoorName(ROOM.listBet, "red3"));
              ROOM.listBetEquals.red4.push(...GameUtils.getBetByDoorName(ROOM.listBet, "red4"));
              ROOM.listBetEquals.white3.push(...GameUtils.getBetByDoorName(ROOM.listBet, "white3"));
              ROOM.listBetEquals.white4.push(...GameUtils.getBetByDoorName(ROOM.listBet, "white4"));

              ROOM.listBet = []; // reset để chờ thanh toán phiên
              // // gắn lại listbetShow
              // ROOM.listBetShow = GameUtils.sortArrByTimeAsc([
              //     ...ROOM.listBetEquals.even,
              //     ...ROOM.listBetEquals.even_low,
              //     ...ROOM.listBetEquals.even_high,
              //     ...ROOM.listBetEquals.odd,
              //     ...ROOM.listBetEquals.odd_low,
              //     ...ROOM.listBetEquals.odd_high,
              //     ...ROOM.listBetEquals.red3,
              //     ...ROOM.listBetEquals.red4,
              //     ...ROOM.listBetEquals.white3,
              //     ...ROOM.listBetEquals.white4,
              // ]);

              // console.log(ROOM.listBetEquals);

              // console.log(ROOM.listBetShow);
              GameUtils.sortArrByTimeAsc([
                     ...ROOM.listBetEquals.even,
                     ...ROOM.listBetEquals.even_low,
                     ...ROOM.listBetEquals.even_high,
                     ...ROOM.listBetEquals.odd,
                     ...ROOM.listBetEquals.odd_low,
                     ...ROOM.listBetEquals.odd_high,
                     ...ROOM.listBetEquals.red3,
                     ...ROOM.listBetEquals.red4,
                     ...ROOM.listBetEquals.white3,
                     ...ROOM.listBetEquals.white4,
              ]);

              // console.log(ROOM.listBetShow);
       };
};
