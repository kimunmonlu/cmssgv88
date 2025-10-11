const utils = require("./utils");

module.exports = function (ws, app) {
       // Sicbo
       // require("./games/sicbo")(ws, app);
       // Khởi tạo nơi lưu trữ trò chơi
       GAMES.SICBO = {
              UTIL: utils, // Lưu trữ các hàm, phương thức để hỗ trợ trò chơi
              ROOMS: {}, // Lưu trữ các phòng chơi
       };

       // // Tạo phòng public demo
       require("./init.default_public_room")(ws, app);
       // require("./init.multi_random_room")(ws, app);


       // setTimeout(() => {
       //        console.log(GAMES.SICBO.UTIL.userIsContractorInGame(GAMES.SICBO.ROOMS, "1"));
       // }, 10000);

       // recovery (khôi phục) room khi server restart

       // // Tạo phòng private demo
       // require("./init.default_private_room")(ws, app);
};
