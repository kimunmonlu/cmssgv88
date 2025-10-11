/***
 * Tương ứng như sau : ( dựa trên bàn phím phụ của PC )
- Số 7 : 4 đỏ
- Số 8 : 4 trắng
- Số 9 : sấp đôi .
- Số 4 : 3 đỏ
- Số 5 : 3 trắng
- Số false : Start
 */

const StartGameCountDown = require("./command/start_game");
const ResultGame = require("./command/result_game");

module.exports = async (ws, data) => {
       switch (data.command) {
              case "0": // Start
                     await StartGameCountDown(ws);
                     break;
              // case "1": //
              //     ResultGame(ws, [false, false, false, false]);
              //     break;
              // case "2": //
              //     ResultGame(ws, [false, false, false, false]);
              //     break;
              // case "3": //
              //     ResultGame(ws, [false, false, false, false]);
              //     break;
              case "4": //
                     await ResultGame(ws, [true, true, true, false], data);
                     break;
              case "5": //
                     await ResultGame(ws, [false, false, false, true], data);
                     break;
              // case "6": //
              //     ResultGame(ws, [true, true, true, true]);
              //     break;
              case "7": //
                     await ResultGame(ws, [true, true, true, true], data);
                     break;
              case "8": //
                     await ResultGame(ws, [false, false, false, false], data);
                     break;
              case "9": //
                     await ResultGame(ws, [true, true, false, false], data);
                     break;

              default:
                     return ws.red(RESP_DATA.ERROR(500, "Lệnh không hợp lệ!", data));
       }
};
