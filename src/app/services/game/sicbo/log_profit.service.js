const Table = require("cli-table3");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameSicboOwnerRoomModel } = require("@Models/game/sicbo/sicbo_owner_room.model");
const { GameSicboContractorRoomModel } = require("@Models/game/sicbo/sicbo_contractor_room.model");
const { GameSicboDealerRoomModel } = require("@Models/game/sicbo/sicbo_dealer_room.model");
const { GameSicboUserTipModel } = require("@Models/game/sicbo/sicbo_user_tips.model");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { GameSicboPrivateRoomUserModel } = require("@Models/game/sicbo/sicbo_private_room_user.model");
const { splitAndSendMessage } = require("@Utils/telegram-bot/splitMessage");

module.exports = {
       SaveProfitOwnerRoom: async (session, owner) => {
              try {
                     if (!owner) return;

                     await DATABASE_UTIL.withTransaction(async (transaction) => {
                            const ownerGameRoom = await GameSicboOwnerRoomModel.findOne({
                                   where: {
                                          room_code: session.room_code,
                                          session: session.session,
                                          uid: owner.info.id,
                                   },
                                   order: [["createdAt", "DESC"]],
                                   lock: transaction.LOCK.UPDATE,
                                   transaction,
                            });
                            if (!ownerGameRoom) return;
                            ownerGameRoom.after_balance = owner.after_balance;
                            await ownerGameRoom.save({ transaction });

                            return true;
                     }, `Sicbo: SaveProfitOwnerRoom: ${session.room_code}, Session: ${session.session}`);
              } catch (e) {
                     console.log(e);
                     return;
              }
       },
       SaveProfitContractorRoom: async (session, contractor) => {
              try {
                     if (!contractor) return;

                     await DATABASE_UTIL.withTransaction(async (transaction) => {
                            const contractorGameRoom = await GameSicboContractorRoomModel.findOne({
                                   where: {
                                          room_code: session.room_code,
                                          session: session.session,
                                          uid: contractor.info.id,
                                   },
                                   order: [["createdAt", "DESC"]],
                                   lock: transaction.LOCK.UPDATE,
                                   transaction,
                            });

                            if (!contractorGameRoom) return;
                            contractorGameRoom.after_balance = contractor.after_balance;
                            await contractorGameRoom.save({
                                   transaction,
                            });

                            return true;
                     }, `Sicbo: SaveProfitContractorRoom: ${session.room_code}, Session: ${session.session}`);
              } catch (e) {
                     console.log(e);
                     return;
              }
       },
       SaveProfitDealerRoom: async (session, dealer) => {
              try {
                     if (!dealer) return;

                     await DATABASE_UTIL.withTransaction(async (transaction) => {
                            const dealerGameRoom = await GameSicboDealerRoomModel.findOne({
                                   where: {
                                          room_code: session.room_code,
                                          session: session.session,
                                          dealer_uid: dealer.info.id,
                                   },
                                   order: [["createdAt", "DESC"]],
                                   lock: transaction.LOCK.UPDATE,
                                   transaction,
                            });
                            if (!dealerGameRoom) return;
                            dealerGameRoom.after_balance = dealer.info.balance;
                            await dealerGameRoom.save({ transaction });

                            return true;
                     }, `Sicbo: SaveProfitContractorRoom: ${session.room_code}, Session: ${session.session}`);
              } catch (e) {
                     console.log(e);
                     return;
              }
       },
       sendContractorReport: async (ROOM, report) => {
              try {
                     const GAME = GAMES.SICBO;
                     const GameUtils = GAME.UTIL;

                     if (ROOM.contractor.info == null) return;
                     if (report.total_bet == 0) return;
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.contractor.info.id },
                     });
                     if (!user) return;
                     if (!user.verify || user.telegram_id == null) return;

                     let result_dice = report.session_result.sort((a, b) => a - b);

                     let headerTable = "";
                     headerTable += ` Bàn chơi: ${report.room_code}   `;
                     headerTable += `Kết quả: ${GameUtils.getWinningDoorsText(report.session_result)} ${result_dice.join("-")}\n`;
                     headerTable += ` ${OS_TIME(report.time).format("HH:mm:ss DD/MM/YYYY")}   `;
                     headerTable += `Phiên: #${report.session}`;

                     let bodyTable = new Table({
                            head: ["Cửa đặt", "Tổng nhận", "Trả thưởng", "Phí"],
                            // colWidths: [20, 20, 20, 20],  // Điều chỉnh chiều rộng cột nếu cần
                            wordWrap: true, // Căn chỉnh tự động để không bị tràn
                            // style: { 'padding-left': 1, 'padding-right': 1 }
                     });

                     let TOTAL_LOSE = 0;
                     let TOTAL_WIN = 0;
                     Object.entries(report.bet_door).forEach(([key, value]) => {
                            if (value.total_bet > 0) { // Chỉ thêm cửa có đặt cược
                                   bodyTable.push([
                                          GameUtils.getDoorsText(key),
                                          UTIL.abbreviateNumber(value.total_bet),
                                          value.total_win > 0
                                                 ? `+${UTIL.abbreviateNumber(value.total_win)}`
                                                 : value.total_lose > 0
                                                   ? `-${UTIL.abbreviateNumber(value.total_lose)}`
                                                   : "0",
                                          UTIL.abbreviateNumber(value.total_fee),
                                   ]);
                            }
                            TOTAL_LOSE += value.total_lose > 0 ? value.total_lose : 0;
                            TOTAL_WIN += value.total_win > 0 ? value.total_win : 0;
                     });

                     let total_lose = TOTAL_LOSE > 0 ? `-${UTIL.abbreviateNumber(Math.abs(TOTAL_LOSE))}` : 0;

                     bodyTable.push([
                            "Tổng: ",
                            UTIL.abbreviateNumber(report.total_bet),
                            total_lose,
                            UTIL.abbreviateNumber(report.total_fee),
                     ]);

                     let profit = TOTAL_WIN - TOTAL_LOSE;
                     profit =
                            profit > 0
                                   ? `+${UTIL.abbreviateNumber(Math.abs(profit))}`
                                   : profit < 0
                                     ? `-${UTIL.abbreviateNumber(Math.abs(profit))}`
                                     : 0;

                     let footerTable = "";
                     footerTable += ` Tổng được:     ${profit}\n`;
                     footerTable += ` Phí:            ${UTIL.numberWithCommas(report.total_fee)}\n`;
                     footerTable += ` Số dư trước đó: ${UTIL.numberWithCommas(report.contractor.before_balance)}\n`;
                     footerTable += ` Số dư thay đổi: ${UTIL.numberWithCommas(report.contractor.after_balance)}`;

                     // Lấy bảng dưới dạng chuỗi
                     bodyTable = bodyTable.toString();
                     // Loại bỏ mã màu ANSI khỏi chuỗi bảng
                     bodyTable = UTIL.removeAnsiColors(bodyTable);

                     // console.log(`Sicbo: Sending contractor report to ${user.telegram_id}`);

                     return splitAndSendMessage(
                            user.telegram_id,
                            headerTable,
                            bodyTable,
                            footerTable,
                            {
                                   parse_mode: "MarkdownV2",
                                   reply_markup: {
                                          remove_keyboard: true,
                                   },
                            }
                     );
              } catch (e) {
                     console.log(e);
                     console.log("Sicbo: Telegram: Error send contractor report: ", e.message);
              }
       },
       sendOwnerReport: async (ROOM, report) => {
              try {
                     if (ROOM.roomType != GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) return;
                     const GAME = GAMES.SICBO;
                     const GameUtils = GAME.UTIL;

                     if (ROOM.owner.info == null) return;
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.owner.info.id }
                     });
                     if (!user) return;
                     if (!user.verify || user.telegram_id == null) return;

                     let result_dice = report.session_result.sort((a, b) => a - b);

                     let headerTable = "";
                     headerTable += ` Bàn chơi: ${report.room_code}   `;
                     headerTable += `Kết quả: ${GameUtils.getWinningDoorsText(report.session_result)} ${result_dice.join("-")}\n`;
                     headerTable += ` ${OS_TIME(report.time).format("HH:mm:ss DD/MM/YYYY")}   `;
                     headerTable += `Phiên: #${report.session}`;

                     let bodyTable = new Table({
                            head: ["Cửa đặt", "Tổng nhận", "Trả thưởng", "Phí"],
                            wordWrap: true,
                     });

                     let TOTAL_LOSE = 0;
                     let TOTAL_WIN = 0;
                     Object.entries(report.bet_door).forEach(([key, value]) => {
                            bodyTable.push([
                                   GameUtils.getDoorsText(key),
                                   UTIL.abbreviateNumber(value.total_bet),
                                   value.total_win > 0
                                          ? `+${UTIL.abbreviateNumber(value.total_win)}`
                                          : value.total_lose > 0
                                            ? `-${UTIL.abbreviateNumber(value.total_lose)}`
                                            : "0",
                                   UTIL.abbreviateNumber(value.total_fee),
                            ]);
                            TOTAL_LOSE += value.total_lose > 0 ? value.total_lose : 0;
                            TOTAL_WIN += value.total_win > 0 ? value.total_win : 0;
                     });

                     let total_lose = TOTAL_LOSE > 0 ? `-${UTIL.abbreviateNumber(Math.abs(TOTAL_LOSE))}` : 0;

                     bodyTable.push([
                            "Tổng: ",
                            UTIL.abbreviateNumber(report.total_bet),
                            total_lose,
                            UTIL.abbreviateNumber(report.total_fee),
                     ]);

                     let profit = TOTAL_WIN - TOTAL_LOSE;
                     profit =
                            profit > 0
                                   ? `+${UTIL.abbreviateNumber(Math.abs(profit))}`
                                   : profit < 0
                                     ? `-${UTIL.abbreviateNumber(Math.abs(profit))}`
                                     : 0;

                     let footerTable = "";
                     footerTable += ` Tổng được:     ${profit}\n`;
                     footerTable += ` Phí:            ${UTIL.numberWithCommas(report.total_fee)}\n`;
                     footerTable += ` Số dư trước đó: ${UTIL.numberWithCommas(report.owner.before_balance)}\n`;
                     footerTable += ` Số dư thay đổi: ${UTIL.numberWithCommas(report.owner.after_balance)}`;

                     bodyTable = bodyTable.toString();
                     bodyTable = UTIL.removeAnsiColors(bodyTable);

                     console.log(`Sicbo: Sending owner report to ${user.telegram_id}`);

                     return splitAndSendMessage(
                            user.telegram_id,
                            headerTable,
                            bodyTable,
                            footerTable,
                            {
                                   parse_mode: "MarkdownV2",
                                   reply_markup: {
                                          remove_keyboard: true,
                                   },
                            }
                     );
              } catch (error) {
                     console.log(error);
                     console.log("Sicbo: Telegram: Error send owner report: ", error.message);
              }
       },
       sendOwnerTransferNotifyReport: async (ROOM, report) => {
              try {
                     const GAME = GAMES.SICBO;
                     const GameUtils = GAME.UTIL;

                     if (ROOM.roomType != GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) return;
                     if (ROOM.owner.info == null) return;
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.owner.info.id },
                     });
                     if (!user) return;
                     if (!user.verify || user.telegram_id == null) return;

                     let headerTable = "";
                     headerTable += ` Bàn chơi: ${report.room_code}\n`;
                     headerTable += ` Thời gian: ${OS_TIME(report.time).format("HH:mm:ss DD/MM/YYYY")}\n`;
                     // headerTable += ` Phiên: #${report.session}\n`;
                     headerTable += ` Chủ phòng: ${user.nickname}\n`;
                     headerTable += ` Chuyển điểm đến:`;

                     let bodyTable = new Table({
                            head: ["Tài khoản nhận", "Số điểm nhận", "Số dư"],
                            // colWidths: [20, 20],  // Điều chỉnh chiều rộng cột nếu cần
                            wordWrap: true, // Căn chỉnh tự động để không bị tràn
                            style: { "padding-left": 1, "padding-right": 1 },
                     });

                     bodyTable.push([
                            report.nickname,
                            UTIL.abbreviateNumber(report.amount, 2),
                            UTIL.abbreviateNumber(report.owner_balance, 2),
                     ]);

                     // Lấy bảng dưới dạng chuỗi
                     bodyTable = bodyTable.toString();
                     // Loại bỏ mã màu ANSI khỏi chuỗi bảng
                     bodyTable = UTIL.removeAnsiColors(bodyTable);

                     let footerTable = "";

                     console.log(`Sicbo: Sending owner transfer notify report to ${user.telegram_id}`);

                     return splitAndSendMessage(
                            user.telegram_id,
                            headerTable,
                            bodyTable,
                            footerTable,
                            {
                                   parse_mode: "MarkdownV2",
                                   reply_markup: {
                                          remove_keyboard: true,
                                   },
                            }
                     );
              } catch (error) {
                     console.log(error);
                     console.log("Sicbo: Telegram: Error send owner transfer notify report: ", error.message);
              }
       },
       sendOwnerTipDealerNotifyReport: async (ROOM, isEnded = false) => {
              try {
                     if (ROOM.roomType != GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) return;
                     const GAME = GAMES.SICBO;
                     const GameUtils = GAME.UTIL;

                     if (ROOM.owner.info == null) return;
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.owner.info.id },
                     });
                     if (!user) return;
                     if (!user.verify || user.telegram_id == null) return;

                     let match = {};
                     match.room_code = ROOM.roomCode;
                     if (!isEnded) match.session = ROOM.session;

                     const userTips = await GameSicboUserTipModel.findAll({
                            where: match,
                            order: [["createdAt", "ASC"]],
                     });

                     if (userTips.length == 0) return;

                     let transformData = {};
                     transformData["tip"] = [];
                     transformData["total"] = 0;

                     userTips.forEach((tip) => {
                            transformData["tip"].push({
                                   username: tip.username,
                                   amount: tip.amount,
                            });
                            transformData["total"] += tip.amount;
                     });

                     // Gộp các tip của cùng một người
                     let mergedTips = {};
                     transformData.tip.forEach((item) => {
                            if (mergedTips[item.username]) {
                                   mergedTips[item.username] += item.amount;
                            } else {
                                   mergedTips[item.username] = item.amount;
                            }
                     });
                     // Chuyển mergedTips thành mảng nếu cần
                     let mergedTipArray = Object.keys(mergedTips).map((username) => {
                            return {
                                   username: username,
                                   amount: mergedTips[username],
                            };
                     });
                     transformData.tip = mergedTipArray;

                     // example data
                     // {
                     //     tip: [
                     //         { username: 'kunkeypr', amount: 230000 },
                     //         { username: 'nomi123', amount: 20000 }
                     //     ],
                     //     total: 250000
                     // }

                     let headerTable = "";
                     headerTable += ` Bàn chơi: ${ROOM.roomCode}\n`;
                     headerTable += ` Thời gian: ${OS_TIME().format("HH:mm:ss DD/MM/YYYY")}\n`;
                     if (!isEnded) headerTable += ` Phiên: #${ROOM.session}\n`;
                     headerTable += ` Chủ phòng: ${user.nickname}`;

                     let bodyTable = new Table({
                            head: ["Tài khoản", "Tip Dealer"],
                            // colWidths: [20, 20],  // Điều chỉnh chiều rộng cột nếu cần
                            wordWrap: true, // Căn chỉnh tự động để không bị tràn
                            style: { "padding-left": 1, "padding-right": 1 },
                     });

                     const usernames = transformData.tip.map((item) => item.username);
                     const users = await Promise.all(
                            usernames.map((username) =>
                                   AppUserModel.findOne({
                                          where: { username },
                                          attributes: ["username", "nickname"],
                                   }),
                            ),
                     );
                     const userMap = users.reduce((acc, user) => {
                            if (user) {
                                   acc[user.username] = user.nickname;
                            }
                            return acc;
                     }, {});

                     transformData.tip.forEach((item) => {
                            bodyTable.push([
                                   userMap[item.username] || item.username,
                                   UTIL.numberWithCommas(item.amount, 2),
                            ]);
                     });

                     bodyTable.push(["Tổng: ", UTIL.numberWithCommas(transformData.total, 2)]);

                     // Lấy bảng dưới dạng chuỗi
                     bodyTable = bodyTable.toString();
                     // Loại bỏ mã màu ANSI khỏi chuỗi bảng
                     bodyTable = UTIL.removeAnsiColors(bodyTable);

                     let footerTable = "";

                     const formattedMessage = `\`\`\`\n${headerTable}\n${bodyTable}\n${footerTable}\n\`\`\``;

                     return TELEGRAM_BOT.sendMessage(user.telegram_id, formattedMessage, {
                            parse_mode: "MarkdownV2",
                            reply_markup: {
                                   remove_keyboard: true,
                            },
                     });
              } catch (e) {
                     console.log(e);
                     console.log("Sicbo: Telegram: Error send owner tip dealer notify report: ", e.message);
              }
       },
       sendOwnerPlayerLeaveRoomNotifyReport: async (ROOM, isEnded = false) => {
              try {
                     if (ROOM.roomType != GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) return;
                     if (ROOM.owner.info == null) return;
                     if (!isEnded && ROOM.listPrepLeaveRoom.length == 0) return;

                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.owner.info.id },
                     });
                     if (!user) return;
                     if (!user.verify || user.telegram_id == null) return;

                     let headerTable = "";
                     headerTable += ` Bàn chơi: ${ROOM.roomCode}\n`;
                     headerTable += ` Thời gian: ${OS_TIME().format("HH:mm:ss DD/MM/YYYY")}\n`;
                     if (!isEnded) headerTable += ` Phiên: #${ROOM.session}\n`;
                     headerTable += ` Chủ phòng: ${user.nickname}`;

                     let bodyTable = new Table({
                            head: ["Tài khoản", "Số dư hiện tại"],
                            // colWidths: [20, 20],  // Điều chỉnh chiều rộng cột nếu cần
                            wordWrap: true, // Căn chỉnh tự động để không bị tràn
                            style: { "padding-left": 1, "padding-right": 1 },
                     });

                     let transformData = [];

                     // Nếu phiên chưa kết thúc thì gửi trong danh sách chờ thoát phòng
                     if (!isEnded) {
                            headerTable += `\n THOÁT PHÒNG ĐỘT NGỘT`;
                            await Promise.all(
                                   ROOM.listPrepLeaveRoom.map(async (nickname) => {
                                          const getUsername = await AppUserModel.findOne({
                                                 where: {
                                                        nickname: nickname,
                                                 },
                                                 attributes: ["username", "nickname"],
                                          });
                                          if (!getUsername) return;
                                          const userLeave = await GameSicboPrivateRoomUserModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        username: getUsername.username,
                                                 },
                                                 attributes: ["username", "balance"],
                                          });
                                          if (!userLeave) return;
                                          transformData.push({
                                                 username: getUsername?.nickname || getUsername.username,
                                                 balance: userLeave.balance,
                                          });
                                   }),
                            );
                            transformData.forEach((item) => {
                                   bodyTable.push([item.username, UTIL.numberWithCommas(item.balance, 2)]);
                            });
                     }

                     // Nếu phiên là phiên cuối thì gửi trong danh sách người chơi còn lại trong phòng
                     if (isEnded) {
                            headerTable += `\n PHÒNG CHƠI ĐÃ ĐÓNG`;

                            const listPlayerInRoom = [];
                            Object.values(ROOM.players).forEach((socketConn) => {
                                   console.log(socketConn);
                                   listPlayerInRoom.push(socketConn.nickname);
                            });
                            let totalBalance = 0;
                            await Promise.all(
                                   listPlayerInRoom.map(async (nickname) => {
                                          const getUsername = await AppUserModel.findOne({
                                                 where: {
                                                        nickname: nickname,
                                                 },
                                                 attributes: ["username", "nickname"],
                                          });
                                          if (!getUsername) return;

                                          const userLeave = await GameSicboPrivateRoomUserModel.findOne({
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        username: getUsername.username,
                                                 },
                                                 attributes: ["username", "balance"],
                                          });
                                          if (!userLeave) return;
                                          transformData.push({
                                                 username: getUsername?.nickname || getUsername.username,
                                                 balance: userLeave.balance,
                                          });
                                          totalBalance += userLeave.balance;
                                   }),
                            );

                            transformData.forEach((item) => {
                                   bodyTable.push([item.username, UTIL.numberWithCommas(item.balance, 2)]);
                            });
                            bodyTable.push(["Tổng: ", UTIL.numberWithCommas(totalBalance, 2)]);
                     }

                     // Lấy bảng dưới dạng chuỗi
                     bodyTable = bodyTable.toString();
                     // Loại bỏ mã màu ANSI khỏi chuỗi bảng
                     bodyTable = UTIL.removeAnsiColors(bodyTable);

                     let footerTable = "";

                     const formattedMessage = `\`\`\`\n${headerTable}\n${bodyTable}\n${footerTable}\n\`\`\``;

                     return TELEGRAM_BOT.sendMessage(user.telegram_id, formattedMessage, {
                            parse_mode: "MarkdownV2",
                            reply_markup: {
                                   remove_keyboard: true,
                            },
                     });
              } catch (e) {
                     console.log(e);
                     console.log("Sicbo: Telegram: Error send owner player leave room notify report: ", e.message);
              }
       },
};
