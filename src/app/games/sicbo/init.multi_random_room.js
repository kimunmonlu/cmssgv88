const createRoom = require("./init.create_room");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameSicboContants } = require("@Utils/contanst/game/sicbo");

// const arrUserTest = ["kunkeypr", "jano002", "jano003"];
// for (const user of arrUserTest) {
//     AppUserModel.update({ balance: 1000000 }, { where: { username: user } });
// }

const LimitCreateRoom = 10;

module.exports = async function (ws, app) {

       for (let i = 1; i < LimitCreateRoom + 1; i++) {
              // await UTIL.delay(2);

              let SICBO_GAME = GAMES.SICBO;
              // Tạo phòng mới

              // Random kiểu phòng từ các giá trị ROOM_TYPE_ENUM
              // const roomTypes = Object.values(GameSicboRoom.ROOM_TYPE_ENUM);
              // const typeRoom = roomTypes[Math.floor(Math.random() * roomTypes.length)];
              const roomCode = `${GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC}_${i + 1}`;


              const defaultDealer = await AppUserModel.findOne({
                     where: { account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER },
                     attributes: ["id", "account_type", "name", "username", "balance", "nickname"],
              });

              // xóa phòng cũ trong dữ liệu - chỉ áp
              const deleteRoom = await GameSicboRoom.destroy({
                     where: { room_code: roomCode },
                     force: true,
              });

              await createRoom(
                     ws, // main socket
                     GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC, // room type
                     roomCode, // room code
                     `phòng ${roomCode}`, // room name
                     `phòng ${roomCode}`, // room description
                     null, // pass
                     {
                            timeExpire: 85400 * 30, // thời gian hoạt phòng có thể hết hạn (s - giây)
                            timeBet: 30, // thời gian cược bộ đếm 1

                            dealer: {
                                   info: defaultDealer,
                            },
                            owner: {
                                   info: null,
                            },
                            contractor: {
                                   info: null,
                            },
                            stream: "https://viewer.millicast.com/?streamId=rW222jCmT/myStr3eamName&fullscreen=false&pip=false&cast=false&liveBadge=false&userCount=false&disableSettings=true",
                            maxPlayers: 1000, // số người chơi tối đa được phép vào phòng
                            // bot settings
                            bot: {
                                   status: true, // cho phép bot đặt cược
                                   botFregNumb: 10, // số lượng bot đặt cược trên mỗi giây
                                   allowBotEquals: false, // cho phép sử dụng bot để cân cửa (cược của bot sẽ được ghi nhận vào lịch sử phiên)
                                   showBotOnlineFrom: 10, // số lượng bot online tối thiểu
                                   showBotOnlineTo: 20, // số lượng bot online tối đa
                                   betRangeMin: 100000, // số tiền random tối thiểu
                                   betRangeMax: 150000, // số tiền random tối đa
                            },
                            // bet settings
                            bet: {
                                   minBet: 10000, // số tiền tối thiểu
                                   maxBet: 10000000000, // số tiền tối đa
                                   betStopTime: 0, // thời gian dừng đặt cược - cân cửa lúc này
                            },
                            // điều kiện đăng ký thầu vị
                            contractor_register_require: {
                                   minimum_balance: 500000000, // số dư tối thiểu để đăng ký thầu vị
                                   balance_maintained: 200000000, // số dư duy trì để đăng ký thầu vị
                                   // minimum_balance: 100000, // số dư tối thiểu để đăng ký thầu vị
                                   // balance_maintained: 100000, // số dư duy trì để đăng ký thầu vị
                            },
                            contractor_time_holding: 4, // thời gian giữ thầy vị tối đa
                            // tỉ lệ thắng thua, phế
                            ratio: {
                                   fee: 2, // tiền phế

                                   // ===== Small/Big ===== //
                                   small: { bet: 1, win: 1, max_bet_percent: 100 }, // cửa này có thể nhận max bằng bao nhiêu % so với tổng tiền còn lại của người thầu (Xỉu)
                                   big: { bet: 1, win: 1, max_bet_percent: 100 }, // cửa này có thể nhận max bằng bao nhiêu % so với tổng tiền còn lại của người thầu (Tài)

                                   // ===== Tổng điểm 4–17 =====
                                   sum_4: { bet: 1, win: 50, max_bet_percent: 0.7 },
                                   sum_5: { bet: 1, win: 18, max_bet_percent: 2 },
                                   sum_6: { bet: 1, win: 14, max_bet_percent: 0.6 },
                                   sum_7: { bet: 1, win: 12, max_bet_percent: 1.5 },
                                   sum_8: { bet: 1, win: 8, max_bet_percent: 2.5 },
                                   sum_9: { bet: 1, win: 6, max_bet_percent: 1.4 },
                                   sum_10: { bet: 1, win: 6, max_bet_percent: 3 },
                                   sum_11: { bet: 1, win: 6, max_bet_percent: 3 },
                                   sum_12: { bet: 1, win: 6, max_bet_percent: 1.4 },
                                   sum_13: { bet: 1, win: 8, max_bet_percent: 2.5 },
                                   sum_14: { bet: 1, win: 12, max_bet_percent: 1.5 },
                                   sum_15: { bet: 1, win: 14, max_bet_percent: 0.6 },
                                   sum_16: { bet: 1, win: 18, max_bet_percent: 2 },
                                   sum_17: { bet: 1, win: 50, max_bet_percent: 0.7 },

                                   // ===== Triple =====
                                   triple_any: { bet: 1, win: 25, max_bet_percent: 0.5 },
                                   triple_1: { bet: 1, win: 150, max_bet_percent: 0.1 },
                                   triple_2: { bet: 1, win: 150, max_bet_percent: 0.1 },
                                   triple_3: { bet: 1, win: 150, max_bet_percent: 0.1 },
                                   triple_4: { bet: 1, win: 150, max_bet_percent: 0.1 },
                                   triple_5: { bet: 1, win: 150, max_bet_percent: 0.1 },
                                   triple_6: { bet: 1, win: 150, max_bet_percent: 0.1 },

                                   // ===== Double =====
                                   double_1: { bet: 1, win: 9, max_bet_percent: 2 },
                                   double_2: { bet: 1, win: 9, max_bet_percent: 2 },
                                   double_3: { bet: 1, win: 9, max_bet_percent: 2 },
                                   double_4: { bet: 1, win: 9, max_bet_percent: 2 },
                                   double_5: { bet: 1, win: 9, max_bet_percent: 2 },
                                   double_6: { bet: 1, win: 9, max_bet_percent: 2 },

                                   // ===== Single =====
                                   single_1: { bet: 1, win: 3, max_bet_percent: 5 },
                                   single_2: { bet: 1, win: 3, max_bet_percent: 5 },
                                   single_3: { bet: 1, win: 3, max_bet_percent: 5 },
                                   single_4: { bet: 1, win: 3, max_bet_percent: 5 },
                                   single_5: { bet: 1, win: 3, max_bet_percent: 5 },
                                   single_6: { bet: 1, win: 3, max_bet_percent: 5 },

                                   // ===== Pair =====
                                   pair_1_2: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_1_3: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_1_4: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_1_5: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_1_6: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_2_3: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_2_4: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_2_5: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_2_6: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_3_4: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_3_5: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_3_6: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_4_5: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_4_6: { bet: 1, win: 5, max_bet_percent: 3 },
                                   pair_5_6: { bet: 1, win: 5, max_bet_percent: 3 },
                            },
                     },
              );

              // console.log(XOCDIA_GAME.ROOMS["public"]);

              // XOCDIA_GAME.ROOMS["public"].startCountdown();
              SICBO_GAME.ROOMS[roomCode].startRoomExprireTime();

              // setInterval(() => {
              //     console.log(XOCDIA_GAME.ROOMS["public"].timeRoomExpire);
              // }, 1000);

       }
};
