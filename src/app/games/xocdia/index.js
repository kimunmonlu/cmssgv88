const utils = require("./utils");

module.exports = function (ws, app) {
       // Xóc Đĩa
       // require("./games/xocdia")(ws, app);
       // Khởi tạo nơi lưu trữ trò chơi
       GAMES.XOCDIA = {
              UTIL: utils, // Lưu trữ các hàm, phương thức để hỗ trợ trò chơi
              ROOMS: {}, // Lưu trữ các phòng chơi
       };

       // // Tạo phòng public demo
       require("./init.default_public_room")(ws, app);

       // recovery (khôi phục) room khi server restart

       // // Tạo phòng private demo
       // require("./init.default_private_room")(ws, app);
};
