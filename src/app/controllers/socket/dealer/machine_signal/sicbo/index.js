/***
 * Thao tác bấm của dealer:
 * khi bấm 0: bắt đầu đếm ngược 30s
 * khi hết bộ đếm giây cược thì hệ thống sẽ hoàn tiền cân cửa cho khách xong
 * lúc này sẽ hiển thị bảng chọn kết quả 3 mặt của 3 con xúc xắc trên màn hình trò chơi
 * dealer sẽ bấm 3 lần phím tương ứng với 3 mặt kết quả của 3 con xúc xắc
 * sau đó ấn phím 0 để hệ thống trả thưởng cho khách
 * *** trong trường hợp dealer bấm sai phím kết quả tương ứng với các mặt trong xúc xắc
 * mà chưa bấm phím 0 để xác nhận thì dealer bấm phím 7 để xóa kết quả xúc xắc gần nhất,
 * nếu sai liên tiếp 2 hoặc 3 kết quả thì bấm liên tiếp phím 7 để xóa, tương tự gõ văn bản trên bàn phím
 *
 * sau khi dealer bấm phím 0 để xác nhận kết quả thì hệ thống sẽ tự động tính toán kết quả và trả thưởng cho khách
 * sau khi trả thưởng thì bấm phím 0 để bắt đầu lại trò chơi
 *
 *
 * Tương ứng như sau : ( dựa trên bàn phím phụ của PC )
- Số 1 - 6 : kết quả của 3 con xúc xắc
- Số 7 : Xóa kết quả xúc xắc gần nhất
- Số 0 : Start - Xác nhận kết quả
- Số 7 : Xóa kết quả xúc xắc gần nhất
 */

const StartAndConfirmGame = require("./command/start_and_confirm_game");
const SetResultGame = require("./command/set_result_game");
const RemoveResultSetGame = require("./command/remove_result_set");
const ConfirmResultGame = require("./command/confirm_result_game");

module.exports = async (ws, data) => {
       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];

       if (data?.command) {

              switch (data.command) {
                     case "enter": // Xác nhận kết quả
                            await ConfirmResultGame(ws);
                            break;
                     case "0": // Bắt đầu game mới
                            await StartAndConfirmGame(ws);
                            break;
                     case "1": // Kết quả xúc xắc 1
                            await SetResultGame(ws, 1, data);
                            break;
                     case "2": // Kết quả xúc xắc 2
                            await SetResultGame(ws, 2, data);
                            break;
                     case "3": // Kết quả xúc xắc 3
                            await SetResultGame(ws, 3, data);
                            break;
                     case "4": // Kết quả xúc xắc 4
                            await SetResultGame(ws, 4, data);
                            break;
                     case "5": // Kết quả xúc xắc 5
                            await SetResultGame(ws, 5, data);
                            break;
                     case "6": // Kết quả xúc xắc 6
                            await SetResultGame(ws, 6, data);
                            break;
                     case "7": // Xóa kết quả xúc xắc gần nhất
                            await RemoveResultSetGame(ws, 7, data);
                            break;
                     // case "8": //
                     //        await ResultGame(ws, 8, data);
                     //        break;
                     // case "9": //
                     //        await ResultGame(ws, 9, data);
                     //        break;

                     default:
                            return ws.red(RESP_DATA.ERROR(500, "Lệnh không hợp lệ!", data));
              }
       }
};
