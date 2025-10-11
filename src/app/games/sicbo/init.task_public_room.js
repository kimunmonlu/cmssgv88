/***
 * LOGIC CHO PHÒNG PUBLIC (phòng này có bot)
 */

const _ = require("lodash");
const { AppUserModel } = require("@Models/app/user/user.model");
const GameBetOrderService = require("@Services/game/sicbo/bet_order.service");
const GameRefurnService = require("@Services/game/sicbo/refurn.service");
const GamePaymentService = require("@Services/game/sicbo/payment.service");
const GameLogProfitService = require("@Services/game/sicbo/log_profit.service");
const GameContractorService = require("@Services/game/sicbo/contractor.service");
const GameUtils = GAMES.SICBO.UTIL;

module.exports = async (ROOM) => {
       // Thêm thông tin vào room.
       ROOM.timeRoomExpire = ROOM.timeExpire;

       let timeTask = ROOM.timeBet;

       // store interval task
       ROOM.taskCountTimeRoomExpire;
       ROOM.taskBetInterval;

       let botBetProb = { big: 50, small: 50 }; // xác suất ban đầu cược vào bên nào
       ROOM.botBetProb = _.cloneDeep(botBetProb);

       ROOM.setProbBotBet = function (ssFlatLength = 3, percChange = 10) {
              // kiểm tra xem 3 phiên liên tiếp có kết quả giống nhau hay không
              const isFlatResult = GameUtils.checkLastNSessionsIsFlat(ROOM.listResultSession, ssFlatLength);

              if (isFlatResult) {
                     const lastWinResult = ROOM.listResultSession[ROOM.listResultSession.length - 1];
                     const doorUp = lastWinResult ? "small" : "big"; // Nếu kết quả là chẵn (true), chọn "lẻ", nếu lẻ (false) chọn "chẵn"
                     const doorDown = lastWinResult ? "big" : "small"; // Ngược lại, nếu kết quả là chẵn (true), chọn "chẵn", nếu lẻ (false) chọn "lẻ"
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

       ROOM.startTaskBet = function () {
              ROOM.is_started = true;
              timeTask = ROOM.timeBet;

              // set lại xắc xuất cược cho bot
              ROOM.setProbBotBet();

              // bắt đầu
              ROOM.state = ROOM.STATE_ENUM.START_BET;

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
                            notify_type: "sicbo",
                            notify_data: {
                                   type: "info",
                                   message: "Bắt đầu đặt cược!",
                            },
                     }),
              );

              ROOM.taskBetInterval = setInterval(async () => {
                     ROOM.currentTime = timeTask;
                     timeTask--;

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

                     if (timeTask < 0) {
                            clearInterval(ROOM.taskBetInterval);
                            timeTask = ROOM.timeBet;
                            ROOM.currentTime = 0;
                            // console.log(`Phòng ${ROOM.roomCode}: Đếm ngược cược nhỏ kết thúc!`);

                            // cân bằng tiền cửa thường
                            ROOM.state = ROOM.STATE_ENUM.REFURN_BET;

                            // cân cửa
                            MAIN_SOCKET.UTIL.broadcast(
                                   ROOM.players,
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "sicbo",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Cân cửa và hoàn tiền!",
                                                 time: 300,
                                          },
                                   }),
                            );

                            await ROOM.equalsBet();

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

                            ROOM.state = ROOM.STATE_ENUM.STOP_BET;
                            // dừng cược
                            await ROOM.stopBet();
                     } else {
                            // Gọi bot
                            ROOM.botBet();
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
                     ...ROOM.listBetEquals.big,
                     ...ROOM.listBetEquals.small,
                     ...ROOM.listBetEquals.sum_4,
                     ...ROOM.listBetEquals.sum_5,
                     ...ROOM.listBetEquals.sum_6,
                     ...ROOM.listBetEquals.sum_7,
                     ...ROOM.listBetEquals.sum_8,
                     ...ROOM.listBetEquals.sum_9,
                     ...ROOM.listBetEquals.sum_10,
                     ...ROOM.listBetEquals.sum_11,
                     ...ROOM.listBetEquals.sum_12,
                     ...ROOM.listBetEquals.sum_13,
                     ...ROOM.listBetEquals.sum_14,
                     ...ROOM.listBetEquals.sum_15,
                     ...ROOM.listBetEquals.sum_16,
                     ...ROOM.listBetEquals.sum_17,
                     ...ROOM.listBetEquals.triple_any,
                     ...ROOM.listBetEquals.triple_1,
                     ...ROOM.listBetEquals.triple_2,
                     ...ROOM.listBetEquals.triple_3,
                     ...ROOM.listBetEquals.triple_4,
                     ...ROOM.listBetEquals.triple_5,
                     ...ROOM.listBetEquals.triple_6,
                     ...ROOM.listBetEquals.double_1,
                     ...ROOM.listBetEquals.double_2,
                     ...ROOM.listBetEquals.double_3,
                     ...ROOM.listBetEquals.double_4,
                     ...ROOM.listBetEquals.double_5,
                     ...ROOM.listBetEquals.double_6,
                     ...ROOM.listBetEquals.single_1,
                     ...ROOM.listBetEquals.single_2,
                     ...ROOM.listBetEquals.single_3,
                     ...ROOM.listBetEquals.single_4,
                     ...ROOM.listBetEquals.single_5,
                     ...ROOM.listBetEquals.single_6,
                     ...ROOM.listBetEquals.pair_1_2,
                     ...ROOM.listBetEquals.pair_1_3,
                     ...ROOM.listBetEquals.pair_1_4,
                     ...ROOM.listBetEquals.pair_1_5,
                     ...ROOM.listBetEquals.pair_1_6,
                     ...ROOM.listBetEquals.pair_2_3,
                     ...ROOM.listBetEquals.pair_2_4,
                     ...ROOM.listBetEquals.pair_2_5,
                     ...ROOM.listBetEquals.pair_2_6,
                     ...ROOM.listBetEquals.pair_3_4,
                     ...ROOM.listBetEquals.pair_3_5,
                     ...ROOM.listBetEquals.pair_3_6,
                     ...ROOM.listBetEquals.pair_4_5,
                     ...ROOM.listBetEquals.pair_4_6,
                     ...ROOM.listBetEquals.pair_5_6,
              ]);

              const importBet = GameBetOrderService.ImportBetOrder(ROOM.roomCode, ROOM.session, listBetImport);

              ROOM.listBet = []; // reset danh sách các bản ghi cược hiện tại
              ROOM.listBetEquals = {
                     big: [],
                     small: [],
                     sum_4: [],
                     sum_5: [],
                     sum_6: [],
                     sum_7: [],
                     sum_8: [],
                     sum_9: [],
                     sum_10: [],
                     sum_11: [],
                     sum_12: [],
                     sum_13: [],
                     sum_14: [],
                     sum_15: [],
                     sum_16: [],
                     sum_17: [],
                     triple_any: [],
                     triple_1: [],
                     triple_2: [],
                     triple_3: [],
                     triple_4: [],
                     triple_5: [],
                     triple_6: [],
                     double_1: [],
                     double_2: [],
                     double_3: [],
                     double_4: [],
                     double_5: [],
                     double_6: [],
                     single_1: [],
                     single_2: [],
                     single_3: [],
                     single_4: [],
                     single_5: [],
                     single_6: [],
                     pair_1_2: [],
                     pair_1_3: [],
                     pair_1_4: [],
                     pair_1_5: [],
                     pair_1_6: [],
                     pair_2_3: [],
                     pair_2_4: [],
                     pair_2_5: [],
                     pair_2_6: [],
                     pair_3_4: [],
                     pair_3_5: [],
                     pair_3_6: [],
                     pair_4_5: [],
                     pair_4_6: [],
                     pair_5_6: []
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
                                          door_win: GameUtils.getSicboWinningDoors(session.result),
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
                                          door_win: GameUtils.getSicboWinningDoors(session.result),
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
       ROOM.botBet = function () {
              if (ROOM.bot.status && ROOM.LIST_BOT_BET.length) {
                     let i = 0;
                     let numbBotUse = (100 / 100) * ROOM.bot.botFregNumb; // sử dụng 100% trên tổng số bot đặt cược trên giây
                     for (i = 0; i < numbBotUse; i++) {
                            if (ROOM.currentTime > ROOM.bet.betStopTime) {
                                   let bot = ROOM.LIST_BOT_BET[i];
                                   if (!!bot) {
                                          const botCreateBet = GameUtils.botCreateBet(ROOM, bot);
                                          ROOM.LIST_BOT_BET.splice(i, 1); // Xoá bot đã đặt tránh trùng lặp
                                   }
                                   bot = null;
                            }
                     }
              }
       };

       /*** CÂN CỬA ***/
       ROOM.equalsBet = async function () {
              const listSmall = GameUtils.getBetByDoorName(ROOM.listBet, "small");
              const listBig = GameUtils.getBetByDoorName(ROOM.listBet, "big");
              const equals = GameUtils.equalsTwoDoor(listBig, listSmall);

              ROOM.listBetEquals.small = equals.small;
              ROOM.listBetEquals.big = equals.big;

              ROOM.listBetEquals.sum_4 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_4");
              ROOM.listBetEquals.sum_5 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_5");
              ROOM.listBetEquals.sum_6 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_6");
              ROOM.listBetEquals.sum_7 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_7");
              ROOM.listBetEquals.sum_8 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_8");
              ROOM.listBetEquals.sum_9 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_9");
              ROOM.listBetEquals.sum_10 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_10");
              ROOM.listBetEquals.sum_11 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_11");
              ROOM.listBetEquals.sum_12 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_12");
              ROOM.listBetEquals.sum_13 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_13");
              ROOM.listBetEquals.sum_14 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_14");
              ROOM.listBetEquals.sum_15 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_15");
              ROOM.listBetEquals.sum_16 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_16");
              ROOM.listBetEquals.sum_17 = GameUtils.getBetByDoorName(ROOM.listBet, "sum_17");
              ROOM.listBetEquals.triple_any = GameUtils.getBetByDoorName(ROOM.listBet, "triple_any");
              ROOM.listBetEquals.triple_1 = GameUtils.getBetByDoorName(ROOM.listBet, "triple_1");
              ROOM.listBetEquals.triple_2 = GameUtils.getBetByDoorName(ROOM.listBet, "triple_2");
              ROOM.listBetEquals.triple_3 = GameUtils.getBetByDoorName(ROOM.listBet, "triple_3");
              ROOM.listBetEquals.triple_4 = GameUtils.getBetByDoorName(ROOM.listBet, "triple_4");
              ROOM.listBetEquals.triple_5 = GameUtils.getBetByDoorName(ROOM.listBet, "triple_5");
              ROOM.listBetEquals.triple_6 = GameUtils.getBetByDoorName(ROOM.listBet, "triple_6");
              ROOM.listBetEquals.double_1 = GameUtils.getBetByDoorName(ROOM.listBet, "double_1");
              ROOM.listBetEquals.double_2 = GameUtils.getBetByDoorName(ROOM.listBet, "double_2");
              ROOM.listBetEquals.double_3 = GameUtils.getBetByDoorName(ROOM.listBet, "double_3");
              ROOM.listBetEquals.double_4 = GameUtils.getBetByDoorName(ROOM.listBet, "double_4");
              ROOM.listBetEquals.double_5 = GameUtils.getBetByDoorName(ROOM.listBet, "double_5");
              ROOM.listBetEquals.double_6 = GameUtils.getBetByDoorName(ROOM.listBet, "double_6");
              ROOM.listBetEquals.single_1 = GameUtils.getBetByDoorName(ROOM.listBet, "single_1");
              ROOM.listBetEquals.single_2 = GameUtils.getBetByDoorName(ROOM.listBet, "single_2");
              ROOM.listBetEquals.single_3 = GameUtils.getBetByDoorName(ROOM.listBet, "single_3");
              ROOM.listBetEquals.single_4 = GameUtils.getBetByDoorName(ROOM.listBet, "single_4");
              ROOM.listBetEquals.single_5 = GameUtils.getBetByDoorName(ROOM.listBet, "single_5");
              ROOM.listBetEquals.single_6 = GameUtils.getBetByDoorName(ROOM.listBet, "single_6");
              ROOM.listBetEquals.pair_1_2 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_1_2");
              ROOM.listBetEquals.pair_1_3 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_1_3");
              ROOM.listBetEquals.pair_1_4 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_1_4");
              ROOM.listBetEquals.pair_1_5 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_1_5");
              ROOM.listBetEquals.pair_1_6 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_1_6");
              ROOM.listBetEquals.pair_2_3 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_2_3");
              ROOM.listBetEquals.pair_2_4 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_2_4");
              ROOM.listBetEquals.pair_2_5 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_2_5");
              ROOM.listBetEquals.pair_2_6 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_2_6");
              ROOM.listBetEquals.pair_3_4 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_3_4");
              ROOM.listBetEquals.pair_3_5 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_3_5");
              ROOM.listBetEquals.pair_3_6 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_3_6");
              ROOM.listBetEquals.pair_4_5 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_4_5");
              ROOM.listBetEquals.pair_4_6 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_4_6");
              ROOM.listBetEquals.pair_5_6 = GameUtils.getBetByDoorName(ROOM.listBet, "pair_5_6");

              if (equals.chenhLech > 0) {
                     let doorRefurn = [];
                     if (equals.tongTienBig > equals.tongTienSmall) doorRefurn = ROOM.listBetEquals.big;
                     if (equals.tongTienSmall > equals.tongTienBig) doorRefurn = ROOM.listBetEquals.small;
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
              if (ROOM.betDoorAmount.big > ROOM.betDoorAmount.small) {
                     ROOM.betDoorAmount.big = ROOM.betDoorAmount.small;
              }
              if (ROOM.betDoorAmount.small > ROOM.betDoorAmount.big) {
                     ROOM.betDoorAmount.small = ROOM.betDoorAmount.big;
              }

              ROOM.listBet = []; // reset để chờ lượt cược ô kết

              // cập nhật danh sách cược chuẩn nhất
              GameUtils.updateListBetShow(
                     ROOM.listBetShow,
                     GameUtils.sortArrByTimeAsc([
                            ...ROOM.listBetEquals.big,
                            ...ROOM.listBetEquals.small,
                            ...ROOM.listBetEquals.sum_4,
                            ...ROOM.listBetEquals.sum_5,
                            ...ROOM.listBetEquals.sum_6,
                            ...ROOM.listBetEquals.sum_7,
                            ...ROOM.listBetEquals.sum_8,
                            ...ROOM.listBetEquals.sum_9,
                            ...ROOM.listBetEquals.sum_10,
                            ...ROOM.listBetEquals.sum_11,
                            ...ROOM.listBetEquals.sum_12,
                            ...ROOM.listBetEquals.sum_13,
                            ...ROOM.listBetEquals.sum_14,
                            ...ROOM.listBetEquals.sum_15,
                            ...ROOM.listBetEquals.sum_16,
                            ...ROOM.listBetEquals.sum_17,
                            ...ROOM.listBetEquals.triple_any,
                            ...ROOM.listBetEquals.triple_1,
                            ...ROOM.listBetEquals.triple_2,
                            ...ROOM.listBetEquals.triple_3,
                            ...ROOM.listBetEquals.triple_4,
                            ...ROOM.listBetEquals.triple_5,
                            ...ROOM.listBetEquals.triple_6,
                            ...ROOM.listBetEquals.double_1,
                            ...ROOM.listBetEquals.double_2,
                            ...ROOM.listBetEquals.double_3,
                            ...ROOM.listBetEquals.double_4,
                            ...ROOM.listBetEquals.double_5,
                            ...ROOM.listBetEquals.double_6,
                            ...ROOM.listBetEquals.single_1,
                            ...ROOM.listBetEquals.single_2,
                            ...ROOM.listBetEquals.single_3,
                            ...ROOM.listBetEquals.single_4,
                            ...ROOM.listBetEquals.single_5,
                            ...ROOM.listBetEquals.single_6,
                            ...ROOM.listBetEquals.pair_1_2,
                            ...ROOM.listBetEquals.pair_1_3,
                            ...ROOM.listBetEquals.pair_1_4,
                            ...ROOM.listBetEquals.pair_1_5,
                            ...ROOM.listBetEquals.pair_1_6,
                            ...ROOM.listBetEquals.pair_2_3,
                            ...ROOM.listBetEquals.pair_2_4,
                            ...ROOM.listBetEquals.pair_2_5,
                            ...ROOM.listBetEquals.pair_2_6,
                            ...ROOM.listBetEquals.pair_3_4,
                            ...ROOM.listBetEquals.pair_3_5,
                            ...ROOM.listBetEquals.pair_3_6,
                            ...ROOM.listBetEquals.pair_4_5,
                            ...ROOM.listBetEquals.pair_4_6,
                            ...ROOM.listBetEquals.pair_5_6,
                     ]),
              );
       };
};
