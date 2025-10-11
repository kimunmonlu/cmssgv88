const { DOOR_ENUM, RESULT_TEXT_ENUM, RESULT_FACE_ENUM } = require("@Utils/contanst/game/xocdia");

function generateUniqueKey() {
       return (
              Date.now().toString(36) + // theo timestamp
              "-" +
              Math.random().toString(36).substring(2, 10) + // random
              "-" +
              Math.random().toString(36).substring(2, 10)
       );
}

function findRoomByDealerId(dealerId, rooms) {
       for (const roomCode in rooms) {
              const room = rooms[roomCode];
              if (room?.dealer?.info?.id === dealerId) {
                     return roomCode; // ✅ dealer đang ở phòng này
              }
       }
       return null; // ❌ Không tìm thấy dealer trong phòng nào
}

function findRoomByOwnerId(ownerId, rooms) {
       for (const roomCode in rooms) {
              const room = rooms[roomCode];
              if (room?.owner?.info?.id === ownerId) {
                     return roomCode; // ✅ owner đang ở phòng này
              }
       }
       return null; // ❌ Không tìm thấy owner trong phòng nào
}

function getBetByDoorName(data, doorName) {
       return data.filter((obj) => obj.door === doorName);
}

function getFeeAmount(bet, percent) {
       // Tiền phí sẽ là tiền cược nhân với tỷ lệ phí
       let fee_amount = bet * (percent / 100);
       return fee_amount;
}

function changeNumberByPercent(number, percent, isIncrease) {
       if (isIncrease) {
              // Tăng phần trăm
              return number * (1 + percent / 100);
       } else {
              // Giảm phần trăm
              return number * (1 - percent / 100);
       }
}

function shuffleArray(array) {
       for (let i = array.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [array[i], array[j]] = [array[j], array[i]]; // Hoán đổi vị trí
       }
       return array;
}

function sortArrByTimeAsc(array) {
       return array.sort((a, b) => a.time.valueOf() - b.time.valueOf());
}

function filterNonBotBetOrder(array) {
       return array.filter((betOrder) => betOrder.is_bot !== true);
}

function getXocDiaWinningDoors(result) {
       // Đếm số mặt đỏ (true)
       const red = result.filter(Boolean).length;
       const white = 4 - red;
       const isEven = red % 2 === 0;

       // Các cửa phụ theo chẵn/lẻ
       const doorLinkEven = ["even", "even_low", "even_high"];
       const doorLinkOdd = ["odd", "odd_low", "odd_high"];

       // Cửa đặc biệt theo số lượng
       const specialDoors = [];
       if (red === 4) specialDoors.push("red4");
       if (red === 3) specialDoors.push("red3");
       if (white === 4) specialDoors.push("white4");
       if (white === 3) specialDoors.push("white3");

       // Gộp kết quả
       const door_win = isEven ? doorLinkEven : doorLinkOdd;
       return [...door_win, ...specialDoors];
}

function selectBox(probabilities) {
       const randomNumber = Math.random() * 100; // Tạo số ngẫu nhiên từ 0 đến 100
       let cumulativeProbability = 0;
       for (const box of probabilities) {
              cumulativeProbability += box.probability;
              if (randomNumber <= cumulativeProbability) {
                     return box.name;
              }
       }
       return probabilities[probabilities.length - 1].name; // Trường hợp lỗi
}

function botCreateNormalBet(ROOM, bot) {
       if (ROOM.currentTime <= ROOM.bet.betStopTime) return; // đã qua thời gian được phép cược

       const chipTypes = [
              // { value: 1000, percentage: 10 },
              // { value: 10000, percentage: 30 },
              // { value: 50000, percentage: 50 },
              // { value: 100000, percentage: 10 },
              // { value: 500000, percentage: 5 },
              // { value: 1000000, percentage: 4 },
              // { value: 5000000, percentage: 3 },
              // { value: 10000000, percentage: 2 },
              // { value: 90000, percentage: 50 },
              // { value: 100000, percentage: 50 },
              // { value: 100000, percentage: 50 },
              // { value: 150000, percentage: 50 },
              { value: ROOM.bot.betRangeMin, percentage: 50 },
              { value: ROOM.bot.betRangeMax, percentage: 50 },
       ];

       const totalPercentage = chipTypes.reduce((sum, chip) => sum + chip.percentage, 0);
       const randomNumber = Math.random() * totalPercentage;

       let cumulativePercentage = 0;
       let selectedChip = null;

       for (const chip of chipTypes) {
              cumulativePercentage += chip.percentage;
              if (randomNumber <= cumulativePercentage) {
                     selectedChip = chip.value;
                     break;
              }
       }

       const boxProbabilities = [
              { name: "even", probability: ROOM.botBetProb.even },
              { name: "odd", probability: ROOM.botBetProb.odd },
              // { name: 'red3', probability: 15.8 },
              // { name: 'white3', probability: 15.8 },
              // { name: 'red4', probability: 7.9 },
              // { name: 'white4', probability: 7.9 }
       ];

       // console.log("even: " + ROOM.botBetProb.even + " - odd: " + ROOM.botBetProb.odd);

       const box = selectBox(boxProbabilities);

       ROOM.betDoorAmount[box] += selectedChip;
       ROOM.betPlayerCount[box] += 1;

       if (!ROOM.bot.allowBotEquals) return;

       const betId = generateUniqueKey();
       const betObj = {
              key: betId,
              is_bot: true,
              id: bot.id,
              username: bot.username,
              door: box,
              amount: selectedChip,
              time: OS_TIME(),
       };
       ROOM.listBet.push(betObj);
       ROOM.listBetShow.push(betObj);
}

// function botCreateNormalBet(ROOM, bot) {

//     if (ROOM.currentTime <= ROOM.bet.betStopTime) return; // đã qua thời gian được phép cược

//     const chipTypes = [
//         // { value: 1000, percentage: 10 },
//         { value: 10000, percentage: 30 },
//         { value: 50000, percentage: 50 },
//         { value: 100000, percentage: 10 },
//         { value: 500000, percentage: 5 },
//         { value: 1000000, percentage: 4 },
//         { value: 5000000, percentage: 3 },
//         { value: 10000000, percentage: 2 }
//     ];

//     const totalPercentage = chipTypes.reduce((sum, chip) => sum + chip.percentage, 0);
//     const randomNumber = Math.random() * totalPercentage;

//     let cumulativePercentage = 0;
//     let selectedChip = null;

//     for (const chip of chipTypes) {
//         cumulativePercentage += chip.percentage;
//         if (randomNumber <= cumulativePercentage) {
//             selectedChip = chip.value;
//             break;
//         }
//     }

//     const boxProbabilities = [
//         { name: 'even', probability: ROOM.botBetProb.even },
//         { name: 'odd', probability: ROOM.botBetProb.odd },
//         // { name: 'red3', probability: 15.8 },
//         // { name: 'white3', probability: 15.8 },
//         // { name: 'red4', probability: 7.9 },
//         // { name: 'white4', probability: 7.9 }
//     ];

//     // console.log("even: " + ROOM.botBetProb.even + " - odd: " + ROOM.botBetProb.odd);

//     const box = selectBox(boxProbabilities);

//     ROOM.betDoorAmount[box] += selectedChip;
//     ROOM.betPlayerCount[box] += 1;

//     if (!ROOM.bot.allowBotEquals) return;

//     const betId = generateUniqueKey();
//     const betObj = {
//         key: betId,
//         is_bot: true,
//         id: bot.id,
//         username: bot.username,
//         door: box,
//         amount: selectedChip,
//         time: OS_TIME(),
//     };
//     ROOM.listBet.push(betObj);
//     ROOM.listBetShow.push(betObj);
// };

function botCreateBigBet(ROOM, bot) {
       if (ROOM.currentTime <= ROOM.bet.betStopTime) return; // đã qua thời gian được phép cược

       const chipTypes = [
              // { value: 1000, percentage: 10 },
              { value: 10000, percentage: 30 },
              { value: 50000, percentage: 50 },
              { value: 100000, percentage: 10 },
              { value: 500000, percentage: 5 },
              { value: 1000000, percentage: 4 },
              { value: 5000000, percentage: 3 },
              { value: 10000000, percentage: 2 },
       ];

       const totalPercentage = chipTypes.reduce((sum, chip) => sum + chip.percentage, 0);
       const randomNumber = Math.random() * totalPercentage;

       let cumulativePercentage = 0;
       let selectedChip = null;

       for (const chip of chipTypes) {
              cumulativePercentage += chip.percentage;
              if (randomNumber <= cumulativePercentage) {
                     selectedChip = chip.value;
                     break;
              }
       }

       const boxProbabilities = [
              { name: "red3", probability: 13.86 },
              { name: "white3", probability: 13.86 },
              { name: "red4", probability: 6.93 },
              { name: "white4", probability: 6.93 },
              { name: "even_low", probability: 14.62 },
              { name: "even_high", probability: 14.62 },
              { name: "odd_low", probability: 14.62 },
              { name: "odd_high", probability: 14.62 },
       ];

       const box = selectBox(boxProbabilities);

       ROOM.betDoorAmount[box] += selectedChip;
       ROOM.betPlayerCount[box] += 1;

       if (!ROOM.bot.allowBotEquals) return;

       const betId = generateUniqueKey();
       const betObj = {
              key: betId,
              is_bot: true,
              id: bot.id,
              username: bot.username,
              door: box,
              amount: selectedChip,
              time: OS_TIME(),
       };

       ROOM.listBet.push(betObj);
       ROOM.listBetShow.push(betObj);
}

function equalsTwoDoor(even, odd) {
       // Khởi tạo refurn mặc định cho tất cả người chơi
       even.forEach((player) => {
              player.refurn = 0;
       });
       odd.forEach((player) => {
              player.refurn = 0;
       });

       const tongTienEven = even.reduce((sum, player) => sum + player.amount, 0);
       const tongTienOdd = odd.reduce((sum, player) => sum + player.amount, 0);

       let benThua, benThang, tienThua;

       if (tongTienEven > tongTienOdd) {
              benThua = even;
              benThang = odd;
              tienThua = tongTienEven - tongTienOdd;
       } else if (tongTienOdd > tongTienEven) {
              benThua = odd;
              benThang = even;
              tienThua = tongTienOdd - tongTienEven;
       } else {
              even.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
              odd.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
              return {
                     even,
                     odd,
                     tongTienEven,
                     tongTienOdd,
                     chenhLech: 0,
              };
       }

       // Tạo bản sao và sắp xếp theo thời gian giảm dần
       const benThuaCopy = [...benThua];
       benThuaCopy.sort((a, b) => b.time.valueOf() - a.time.valueOf());

       let tienDaTra = 0;

       for (let i = 0; i < benThuaCopy.length; i++) {
              const nguoiChoi = benThuaCopy[i];
              const soTienCanTra = tienThua - tienDaTra;

              if (soTienCanTra <= 0) break;

              if (nguoiChoi.amount <= soTienCanTra) {
                     nguoiChoi.refurn = nguoiChoi.amount;
                     nguoiChoi.amount = 0;
                     tienDaTra += nguoiChoi.refurn;
              } else {
                     nguoiChoi.refurn = soTienCanTra;
                     nguoiChoi.amount -= soTienCanTra;
                     tienDaTra += soTienCanTra;
                     break;
              }
       }

       // ✅ Sửa tại đây: dùng .key thay vì .id để cập nhật đúng bản ghi
       const capNhatMangGoc = (mangGoc, mangCopy) => {
              for (let i = 0; i < mangGoc.length; i++) {
                     const nguoiChoiGoc = mangGoc[i];
                     const nguoiChoiCopy = mangCopy.find((p) => p.key === nguoiChoiGoc.key);
                     if (nguoiChoiCopy) {
                            nguoiChoiGoc.amount = nguoiChoiCopy.amount;
                            nguoiChoiGoc.refurn = nguoiChoiCopy.refurn || 0;
                     } else {
                            nguoiChoiGoc.refurn = 0;
                     }
                     nguoiChoiGoc.bet_amount = nguoiChoiGoc.amount + nguoiChoiGoc.refurn;
              }
       };

       if (benThua === even) {
              capNhatMangGoc(even, benThuaCopy);
              odd.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
       } else {
              capNhatMangGoc(odd, benThuaCopy);
              even.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
       }

       return {
              even,
              odd,
              tongTienEven,
              tongTienOdd,
              chenhLech: tienThua || 0,
       };
}

function checkLastNSessionsIsFlat(listResultSession, n) {
       // Kiểm tra nếu mảng có ít hơn n phần tử, trả về false
       if (listResultSession.length < n) return false;
       // Lấy n phần tử cuối cùng của mảng
       const lastNElements = listResultSession.slice(-n);
       // Kiểm tra tất cả các phần tử trong mảng con này có giống nhau hay không
       const isFlat = lastNElements.every((result) => result === lastNElements[0]);
       return isFlat;
}

function updateListBetShow(baseList, updatedList) {
       const keyToIndexMap = new Map(baseList.map((item, idx) => [item.key, idx]));

       updatedList.forEach((updatedItem) => {
              const index = keyToIndexMap.get(updatedItem.key);
              if (index !== undefined) {
                     Object.assign(baseList[index], updatedItem);
              }
       });
}

function countPlayerInRoom(RoomPlayers) {
       if (!RoomPlayers) return 0;
       return Object.keys(RoomPlayers).length;
}

function RESP_DATA(RoomCode, dataResp) {
       return {
              xocdia: {
                     room_code: RoomCode,
                     data: dataResp,
              },
       };
}

/****** PLAYER ***/

function addPlayer(ROOM, socket) {
       if (!socket || !socket.UID || typeof socket.red !== "function") return;
       ROOM.players[socket.UID] = socket;
}

function removePlayer(ROOM, identifier) {
       const UID = typeof identifier === "object" ? identifier?.UID : identifier;
       if (!UID) return;
       if (typeof identifier === "object" && typeof identifier.red !== "function") return;
       delete ROOM.players[String(UID)];
}

function removePlayerByUsername(ROOM, username) {
       const UID = Object.keys(ROOM.players).find((key) => ROOM.players[key].username === username);
       if (!UID) return;
       delete ROOM.players[String(UID)];
}

function removePlayerInAllRoom(ROOMS, identifier) {
       const UID = typeof identifier === "object" ? identifier?.UID : String(identifier);

       if (!UID) return;

       // Nếu truyền vào là socket thì kiểm tra .red
       if (typeof identifier === "object" && typeof identifier.red !== "function") return;

       for (const roomName in ROOMS) {
              const room = ROOMS[roomName];

              if (room?.players?.[UID]) {
                     delete room.players[UID];
                     // Optional: log hoặc callback
                     // console.log(`Removed UID ${UID} from room ${roomName}`);
              }
       }
}

/****** ADMIN ***/

function addAdmin(ROOM, socket) {
       if (!socket || !socket.UID || typeof socket.red !== "function") return;
       ROOM.admins[socket.UID] = socket;
}

function removeAdmin(ROOM, identifier) {
       const UID = typeof identifier === "object" ? identifier?.UID : identifier;
       if (!UID) return;
       if (typeof identifier === "object" && typeof identifier.red !== "function") return;
       delete ROOM.admins[String(UID)];
}

function removeAdminByUsername(ROOM, username) {
       const UID = Object.keys(ROOM.admins).find((key) => ROOM.admins[key].username === username);
       if (!UID) return;
       delete ROOM.admins[String(UID)];
}

function removeAdminInAllRoom(ROOMS, identifier) {
       const UID = typeof identifier === "object" ? identifier?.UID : String(identifier);

       if (!UID) return;

       // Nếu truyền vào là socket thì kiểm tra .red
       if (typeof identifier === "object" && typeof identifier.red !== "function") return;

       for (const roomName in ROOMS) {
              const room = ROOMS[roomName];

              if (room?.admins?.[UID]) {
                     delete room.admins[UID];
                     // Optional: log hoặc callback
                     // console.log(`Removed UID ${UID} from room ${roomName}`);
              }
       }
}

function getUserBetSummary(listBet, userId) {
       const createEmptyData = () => ({
              even: 0,
              even_low: 0,
              even_high: 0,
              odd: 0,
              odd_low: 0,
              odd_high: 0,
              red3: 0,
              red4: 0,
              white3: 0,
              white4: 0,
       });

       const bet_door_data = createEmptyData();
       const bet_refurn_data = createEmptyData();

       let total_door = 0;
       let total_refurn = 0;

       for (const bet of listBet) {
              if (bet.id === userId) {
                     const door = bet.door;
                     if (door in bet_door_data) {
                            const amount = Number(bet.amount || 0);
                            const refurn = Number(bet.refurn || 0);

                            bet_door_data[door] += amount;
                            bet_refurn_data[door] += refurn;

                            total_door += amount;
                            total_refurn += refurn;
                     }
              }
       }

       return {
              bet_door: {
                     data: bet_door_data,
                     total: total_door,
              },
              bet_refurn: {
                     data: bet_refurn_data,
                     total: total_refurn,
              },
       };
}

function getDataBetDoors(listBet, doors = [], uid = null) {
       const data = listBet.filter((bet) => {
              const matchDoor = doors.includes(bet.door);
              const matchUID = uid ? bet.id === uid : true; // Nếu có uid thì check, không thì bỏ qua
              return matchDoor && matchUID;
       });
       const total = data.reduce((sum, bet) => sum + (bet.amount || 0), 0);
       return { data, total };
}

function removeBetsByKey(listBet, dataToRemove) {
       const keysToRemove = new Set(dataToRemove.map((bet) => bet.key));
       for (let i = listBet.length - 1; i >= 0; i--) {
              if (keysToRemove.has(listBet[i].key)) {
                     listBet.splice(i, 1);
              }
       }
}

function extractMultiOrders(orders, DOOR_ENUM) {
       const doorList = Object.values(DOOR_ENUM);
       if (!orders || orders.length === 0) return null;

       const plainOrders = orders.map((o) => o.get({ plain: true }));
       const sessionId = plainOrders[0].session;
       const doorTotals = {};
       for (const order of plainOrders) {
              for (const door of doorList) {
                     if (order[door] && order[door] > 0) {
                            doorTotals[door] = (doorTotals[door] || 0) + order.total_bet;
                     }
              }
       }
       const data = Object.entries(doorTotals).map(([door, total]) => ({
              door,
              total,
       }));
       return { session: sessionId, data };
}

function getChildDoorMaxBet(config, totalAmount) {
       const childDoors = ["red3", "red4", "white3", "white4"];
       const result = {};

       for (const door of childDoors) {
              const info = config[door];
              if (!info || typeof info.max_bet_percent !== "number") {
                     result[door] = 0; // nếu không có config hoặc sai định dạng
              } else {
                     result[door] = totalAmount > 0 ? Math.floor((info.max_bet_percent / 100) * totalAmount) : 0;
              }
       }
       return result;
}

function getWinningDoorsText(result) {
       const red = result.filter(Boolean).length;
       const white = 4 - red;
       const isEven = red % 2 === 0;
       if (red == 2 && white == 2) return "Sấp Đôi";
       if (red == 3) return "3 Đỏ";
       if (red == 4) return "4 Đỏ";
       if (white == 3) return "3 Trắng";
       if (white == 4) return "4 Trắng";
       return "Không xác định";
}

function getWinningDoorsText2(result) {
       const red = result.filter(Boolean).length;
       const white = 4 - red;
       const isEven = red % 2 === 0;
       if (red == 2 && white == 2) return RESULT_FACE_ENUM.DOUBLE;
       if (red == 3) return RESULT_FACE_ENUM.RED3;
       if (red == 4) return RESULT_FACE_ENUM.RED4;
       if (white == 3) return RESULT_FACE_ENUM.WHITE3;
       if (white == 4) return RESULT_FACE_ENUM.WHITE4;
}

function getWinningDoorsBoolean(result) {
       const red = result.filter(Boolean).length;
       const white = 4 - red;
       const isEven = red % 2 === 0;
       return isEven;
}

function getDoorsText(door) {
       const doors = {
              even: "Chẵn",
              odd: "Lẻ",
              even_low: "Chẵn 10:9",
              even_high: "Chẵn 9:10",
              odd_low: "Lẻ 10:9",
              odd_high: "Lẻ 9:10",
              red3: "3 Đỏ",
              red4: "4 Đỏ",
              white3: "3 Trắng",
              white4: "4 Trắng",
       };
       return doors[door] || "Không xác định";
}

function removeItemFromArray(arr, valueToRemove) {
       let index;
       while ((index = arr.indexOf(valueToRemove)) !== -1) {
              arr.splice(index, 1); // Xóa tất cả các phần tử có giá trị valueToRemove
       }
       return arr; // Trả về mảng đã được thay đổi
}

// lấy tổng tiền cược của người chơi
function getRefundList(listBetEquals) {
       const refundList = [];

       // Duyệt qua tất cả các cửa
       Object.keys(listBetEquals).forEach(door => {
              const bets = listBetEquals[door];

              // Lọc ra các bet có refurn > 0 (cần hoàn tiền)
              const refunds = bets.filter(bet => bet.refurn > 0);

              // Thêm vào danh sách hoàn tiền
              refundList.push(...refunds);
       });

       return refundList;
}

function getRefundSummaryByUser(listBetEquals) {
       const refundSummary = [];

       // Duyệt qua tất cả các cửa
       Object.keys(listBetEquals).forEach(door => {
              const bets = listBetEquals[door];

              // Lọc ra các bet có amount > 0 (có đặt cược thực tế)
              const activeBets = bets.filter(bet => bet.amount > 0);

              // Nhóm theo user và tính tổng tiền hoàn
              activeBets.forEach(bet => {
                     const userId = bet.id;
                     const username = bet.username;

                     // Tìm user trong mảng refundSummary
                     let userRefund = refundSummary.find(item => item.id === userId);

                     if (!userRefund) {
                            userRefund = {
                                   id: userId,
                                   username: username,
                                   total_refund: 0,
                                   bets: []
                            };
                            refundSummary.push(userRefund);
                     }

                     userRefund.total_refund += bet.amount;
                     userRefund.bets.push(bet);
              });
       });

       return refundSummary;
}



module.exports = {
       RESP_DATA,
       generateUniqueKey,
       addPlayer,
       removePlayer,
       removePlayerByUsername,
       removePlayerInAllRoom,
       addAdmin,
       removeAdmin,
       removeAdminByUsername,
       removeAdminInAllRoom,
       findRoomByOwnerId,
       findRoomByDealerId,
       getFeeAmount,
       shuffleArray,
       getXocDiaWinningDoors,
       sortArrByTimeAsc,
       filterNonBotBetOrder,
       botCreateNormalBet,
       botCreateBigBet,
       getBetByDoorName,
       equalsTwoDoor,
       updateListBetShow,
       countPlayerInRoom,
       getUserBetSummary,
       getDataBetDoors,
       removeBetsByKey,
       extractMultiOrders,
       getChildDoorMaxBet,
       getWinningDoorsText,
       getWinningDoorsText2,
       getWinningDoorsBoolean,
       getDoorsText,
       checkLastNSessionsIsFlat,
       changeNumberByPercent,
       removeItemFromArray,
       getRefundSummaryByUser
};
