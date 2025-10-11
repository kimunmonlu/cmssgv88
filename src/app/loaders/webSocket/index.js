

module.exports = (websocket) => {
       /*** Init varibles to save users authorized ***/
       websocket.users = {};
       websocket.agents = {};
       websocket.admins = {};
       websocket.dealers = {};

       websocket.UTIL = {};

       // Add your other utility functions here

       websocket.UTIL.addToListOnline = (socketClient, usersMap) => {
              if (!socketClient || !socketClient.UID) return;
              usersMap[String(socketClient.UID)] = socketClient;
       };
       /** Xóa socket khỏi danh sách online */
       websocket.UTIL.removeFromListOnline = (socketClient, usersMap) => {
              if (!socketClient || !socketClient.UID) return;
              delete usersMap[String(socketClient.UID)];
       };

       /**
        * Emit trực tiếp cho user nếu online
        */
       websocket.UTIL.emitTo = (uid, data, usersMap) => {
              const socket = usersMap[String(uid)];
              if (socket && socket.readyState === 1 && typeof socket.red === "function") {
                     socket.red(data);
              }
       };

       /**
        * Kiểm tra user có online không
        */
       websocket.UTIL.isOnline = (uid, usersMap) => {
              const socket = usersMap[String(uid)];
              return socket && socket.readyState === 1 ? true : false;
       };

       /**
        * Trả về số lượng socket đang online trong map
        */
       websocket.UTIL.count = (usersMap) => {
              return Object.keys(usersMap).length;
       };

       /**
        * Trả về danh sách UID online
        */
       websocket.UTIL.listOnline = (usersMap) => {
              return Object.keys(usersMap);
       };

       /**
        * Gửi sự kiện tới tất cả socket trong usersMap
        */
       websocket.UTIL.broadcast = (usersMap, data) => {
              Object.values(usersMap).forEach((socket) => {
                     if (socket && socket.readyState === 1 && typeof socket.red === "function") {
                            socket.red(data);
                     }
              });
       };

       /**
        * Ngắt kết nối 1 người dùng theo UID (tuỳ chọn)
        */
       websocket.UTIL.disconnect = (uid, usersMap) => {
              const socket = usersMap[String(uid)];
              if (socket) {
                     socket.close(); // WebSocket tiêu chuẩn dùng `.close()`, không phải `.disconnect()`
                     delete usersMap[String(uid)];
              }
       };

       /**
        * Hàm kiểm tra xem có đang là thầu vị của trò chơi nào không,
        * loại trừ trường hợp đang là thầu vị của trò chơi chơi làm thầu vị,
        * tránh trường hợp đang là thầu vị của game mà không cược được một số cửa cho phép
        */

       websocket.UTIL.userIsContractorInGame = (UID = null, GameSkip = null) => {
              const { GAME_NAME } = require("@Utils/contanst/game");
              let isContractor = false;
              if (!UID) return isContractor;
              const ROOM_CHECK = "public_1";
              try {
                     const sicboRooms = GAMES && GAMES.SICBO && GAMES.SICBO.ROOMS;
                     if (sicboRooms && sicboRooms[ROOM_CHECK]) {
                            if (GameSkip && GameSkip === GAME_NAME.SICBO) return isContractor;
                            const ROOM_DATA = sicboRooms[ROOM_CHECK];
                            if (ROOM_DATA?.contractor?.info?.id == UID) isContractor = true;
                     }

                     const xocdiaRooms = GAMES && GAMES.XOCDIA && GAMES.XOCDIA.ROOMS;
                     if (xocdiaRooms && xocdiaRooms[ROOM_CHECK]) {
                            if (GameSkip && GameSkip === GAME_NAME.XOCDIA) return isContractor;
                            const ROOM_DATA = xocdiaRooms[ROOM_CHECK];
                            if (ROOM_DATA?.contractor?.info?.id == UID) isContractor = true;
                     }

                     return isContractor;
              } catch (error) {
                     console.log(error);
                     return isContractor;
              }
       }
};
