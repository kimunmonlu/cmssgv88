const createRoom = require("./init.create_room");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaContractorRegisterModel } = require("@Models/game/xocdia/xocdia_contractor_register.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");

const roomCode = "phong1";
const ownerUsername = "kunkeypr";

setTimeout(async () => {
       const arrUserTest = [
              "kunkeypr",
              "jano002",
              "jano003",
              "nomi123",
              "jano004",
              "jano005",
              "jano006",
              "jano007",
              "jano008",
              "jano009",
              "jano010",
       ];
       for (const user of arrUserTest) {
              GameXocdiaPrivateRoomUserModel.update(
                     { balance: 5000000000 },
                     {
                            where: {
                                   room_code: roomCode,
                                   username: user,
                            },
                     },
              );
       }
       console.log("done!!!!!!!!!");
}, 1500);

module.exports = async function (ws, app) {
       // await UTIL.delay(3);

       let XOCDIA_GAME = GAMES.XOCDIA;
       // Tạo phòng mới

       const defaultDealer = await AppUserModel.findOne({
              where: { account_type: AppUserModel.ACCOUNT_TYPE_ENUM.DEALER },
       });
       const defaultOwner = await AppUserModel.findOne({
              where: { username: ownerUsername },
       });
       defaultOwner.balance = 0; // ban đầu chủ phòng chưa được bơm tiền

       // xóa phòng cũ trong dữ liệu - chỉ áp dụng lúc test
       const deleteRoom = await GameXocdiaRoom.destroy({
              where: { room_code: roomCode },
              force: true,
       });

       const deleteContrReg = await GameXocdiaContractorRegisterModel.destroy({
              where: { room_code: roomCode },
              force: true,
       });

       await createRoom(
              ws, // main socket
              GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE, // room type
              roomCode, // room code
              "phòng private", // room name
              "phòng private custom", // room description
              null, // pass
              {
                     timeExpire: 85400, // thời gian hoạt phòng có thể hết hạn (s - giây)
                     timeNormalBet: 10, // thời gian cược bộ đếm 1
                     timeBigBet: 10, // thời gian cược bộ đếm 2
                     // timeNormalBet: 15, // thời gian cược bộ đếm 1
                     // timeBigBet: 10, // thời gian cược bộ đếm 2

                     dealer: {
                            info: defaultDealer,
                     },
                     owner: {
                            info: defaultOwner,
                     },
                     contractor: {
                            info: defaultOwner,
                     },
                     stream: "https://video.api-casino.club/mobilemd5.html?Ckey=611011&hash=4226f8844730a9c5eb37d6075f1ae0fc",
                     // stream: "https://viewer.millicast.com/?streamId=rWjCmT/chung-xok&liveBadge=false&userCount=false&disableSettings=true",
                     maxPlayers: 1000, // số người chơi tối đa được phép vào phòng
                     // bot settings
                     bot: {
                            status: true, // cho phép bot đặt cược
                            botFregNumb: 10, // số lượng bot đặt cược trên mỗi giây
                            allowBotEquals: true, // cho phép sử dụng bot để cân cửa (cược của bot sẽ được ghi nhận vào lịch sử phiên)
                     },
                     // bet settings
                     bet: {
                            minBet: 1000, // số tiền tối thiểu
                            maxBet: 10000000000, // số tiền tối đa
                            betStopTime: 0, // thời gian dừng đặt cược - cân cửa lúc này
                     },
                     // điều kiện đăng ký thầu vị
                     contractor_register_require: {
                            minimum_balance: 50000000, // số dư tối thiểu để đăng ký thầu vị
                            balance_maintained: 200000000, // số dư duy trì để đăng ký thầu vị
                            // minimum_balance: 100000, // số dư tối thiểu để đăng ký thầu vị
                            // balance_maintained: 100000, // số dư duy trì để đăng ký thầu vị
                     },
                     // tỉ lệ thắng thua, phế
                     ratio: {
                            fee: 0, // tiền phế
                            even: { bet: 1, win: 1, max_bet_percent: 100 }, // cửa này có thể nhận max bằng bao nhiêu % so với tổng tiền còn lại của người thầu
                            even_low: { bet: 10, win: 9, max_bet_percent: 100 }, // đặt 10 ăn 9
                            even_high: {
                                   bet: 9,
                                   win: 10,
                                   max_bet_percent: 100,
                            }, // đặt 10 ăn 9

                            odd: { bet: 1, win: 1, max_bet_percent: 100 },
                            odd_low: { bet: 10, win: 9, max_bet_percent: 100 }, // đặt 10 ăn 9
                            odd_high: { bet: 9, win: 10, max_bet_percent: 100 }, // đặt 9 ăn 10

                            red3: { bet: 1, win: 3.5, max_bet_percent: 30 },
                            red4: { bet: 1, win: 10, max_bet_percent: 10 },
                            white3: { bet: 1, win: 3.5, max_bet_percent: 30 },
                            white4: { bet: 1, win: 10, max_bet_percent: 10 },
                     },
              },
       );

       // console.log(XOCDIA_GAME.ROOMS["public"]);

       // XOCDIA_GAME.ROOMS["public"].startCountdown();
       XOCDIA_GAME.ROOMS[roomCode].startRoomExprireTime();

       // setInterval(() => {
       //     console.log(XOCDIA_GAME.ROOMS["public"].timeRoomExpire);
       // }, 1000);
};
