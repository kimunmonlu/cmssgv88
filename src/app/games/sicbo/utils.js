const { DOOR_ENUM, RESULT_TEXT_ENUM, RESULT_FACE_ENUM } = require("@Utils/contanst/game/sicbo");
const { ROOM_TYPE: GAME_ROOM_TYPE } = require("@Utils/contanst/game");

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

function getSicboWinningDoors(result) {
       const winningDoors = [];

       // Tính tổng điểm
       const total = result.reduce((sum, value) => sum + value, 0);

       // Thêm cửa Tài/Xỉu
       if (total <= 10) {
              winningDoors.push(DOOR_ENUM.SMALL);
       } else {
              winningDoors.push(DOOR_ENUM.BIG);
       }

       // Thêm cửa tổng điểm
       if (total >= 4 && total <= 17) {
              winningDoors.push(DOOR_ENUM[`SUM_${total}`]);
       }

       // Kiểm tra Triple (bộ ba)
       const counts = {};
       result.forEach(value => {
              counts[value] = (counts[value] || 0) + 1;
       });

       // Kiểm tra có triple không
       for (const [number, count] of Object.entries(counts)) {
              if (count === 3) {
                     winningDoors.push(DOOR_ENUM.TRIPLE_ANY);
                     winningDoors.push(DOOR_ENUM[`TRIPLE_${number}`]);
                     break;
              }
       }

       // Kiểm tra Double (bộ đôi)
       for (const [number, count] of Object.entries(counts)) {
              if (count >= 2) {
                     winningDoors.push(DOOR_ENUM[`DOUBLE_${number}`]);
              }
       }

       // Thêm Single (số đơn)
       result.forEach(value => {
              winningDoors.push(DOOR_ENUM[`SINGLE_${value}`]);
       });

       // Kiểm tra Pair (cặp số)
       const uniqueNumbers = [...new Set(result)].sort();
       for (let i = 0; i < uniqueNumbers.length; i++) {
              for (let j = i + 1; j < uniqueNumbers.length; j++) {
                     const num1 = uniqueNumbers[i];
                     const num2 = uniqueNumbers[j];
                     const pairKey = `PAIR_${Math.min(num1, num2)}_${Math.max(num1, num2)}`;
                     if (DOOR_ENUM[pairKey]) {
                            winningDoors.push(DOOR_ENUM[pairKey]);
                     }
              }
       }

       return winningDoors;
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

function botCreateBet(ROOM, bot) {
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
              { name: "big", probability: ROOM.botBetProb.big },
              { name: "small", probability: ROOM.botBetProb.small },
       ];

       // console.log("big: " + ROOM.botBetProb.big + " - small: " + ROOM.botBetProb.small);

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

function equalsTwoDoor(big, small) {
       // Nếu chỉ có big, small rỗng - hoàn toàn bộ tiền về cho người chơi
       if (big.length > 0 && small.length === 0) {
              const tongTienBigOriginal = big.reduce((sum, player) => sum + player.amount, 0);
              big.forEach(player => {
                     player.refurn = player.amount; // Hoàn toàn bộ tiền cược
                     player.amount = 0; // Số tiền còn lại = 0
                     player.bet_amount = player.refurn; // Số tiền thực tế = số tiền hoàn
              });
              return {
                     big,
                     small,
                     tongTienBig: tongTienBigOriginal, // Giữ nguyên tổng tiền ban đầu để logic hoàn tiền hoạt động
                     tongTienSmall: 0,
                     chenhLech: tongTienBigOriginal, // Chênh lệch = tổng tiền ban đầu
              };
       }
       // Nếu chỉ có small, big rỗng - hoàn toàn bộ tiền về cho người chơi
       if (small.length > 0 && big.length === 0) {
              const tongTienSmallOriginal = small.reduce((sum, player) => sum + player.amount, 0);
              small.forEach(player => {
                     player.refurn = player.amount; // Hoàn toàn bộ tiền cược
                     player.amount = 0; // Số tiền còn lại = 0
                     player.bet_amount = player.refurn; // Số tiền thực tế = số tiền hoàn
              });
              return {
                     big,
                     small,
                     tongTienBig: 0,
                     tongTienSmall: tongTienSmallOriginal, // Giữ nguyên tổng tiền ban đầu để logic hoàn tiền hoạt động
                     chenhLech: tongTienSmallOriginal, // Chênh lệch = tổng tiền ban đầu
              };
       }

       // Khởi tạo refurn mặc định cho tất cả người chơi
       big.forEach((player) => {
              player.refurn = 0;
       });
       small.forEach((player) => {
              player.refurn = 0;
       });

       const tongTienBig = big.reduce((sum, player) => sum + player.amount, 0);
       const tongTienSmall = small.reduce((sum, player) => sum + player.amount, 0);

       let benDu, benIt, tienDu;
       let isBigDu = false;

       if (tongTienBig > tongTienSmall) {
              benDu = big;
              benIt = small;
              tienDu = tongTienBig - tongTienSmall;
              isBigDu = true;
       } else if (tongTienSmall > tongTienBig) {
              benDu = small;
              benIt = big;
              tienDu = tongTienSmall - tongTienBig;
              isBigDu = false;
       } else {
              big.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
              small.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
              return {
                     big,
                     small,
                     tongTienBig,
                     tongTienSmall,
                     chenhLech: 0,
              };
       }

       // Tạo bản sao và sắp xếp theo thời gian GIẢM dần (ưu tiên hoàn cho người đặt SAU)
       const benDuCopy = [...benDu];
       benDuCopy.sort((a, b) => b.time.valueOf() - a.time.valueOf());

       let tienDaHoan = 0;
       for (let i = 0; i < benDuCopy.length; i++) {
              const nguoiChoi = benDuCopy[i];
              const soTienCanHoan = tienDu - tienDaHoan;
              if (soTienCanHoan <= 0) break;
              if (nguoiChoi.amount <= soTienCanHoan) {
                     nguoiChoi.refurn = nguoiChoi.amount;
                     nguoiChoi.amount = 0;
                     tienDaHoan += nguoiChoi.refurn;
              } else {
                     nguoiChoi.refurn = soTienCanHoan;
                     nguoiChoi.amount -= soTienCanHoan;
                     tienDaHoan += soTienCanHoan;
                     break;
              }
       }

       // Cập nhật lại mảng gốc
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

       if (isBigDu) {
              capNhatMangGoc(big, benDuCopy);
              small.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
       } else {
              capNhatMangGoc(small, benDuCopy);
              big.forEach((player) => {
                     player.refurn = 0;
                     player.bet_amount = player.amount;
              });
       }

       // console.log({
       //        big,
       //        small,
       //        tongTienBig,
       //        tongTienSmall,
       //        chenhLech: tienDu || 0,
       //        note: 'Người vào sau sẽ bị hoàn tiền trước để cân bằng cửa'
       // });

       return {
              big,
              small,
              tongTienBig,
              tongTienSmall,
              chenhLech: tienDu || 0,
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
              sicbo: {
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
              ...Object.fromEntries(Object.values(DOOR_ENUM).map(door => [door, 0])),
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
       const childDoors = Object.values(DOOR_ENUM).filter(door => door !== 'small' && door !== 'big');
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
       const sum = result.reduce((sum, value) => sum + value, 0);
       if (sum > 10) return "Tài";
       if (sum <= 10) return "Xỉu";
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
       const total = result.reduce((sum, value) => sum + value, 0);
       return total <= 10 ? false : true;
       // nhỏ hơn 10 là false - xỉu, lớn hơn 10 là true - tài
}

function getDoorsText(door) {
       const doors = {
              "small": "XỈU",
              "big": "TÀI",

              // ===== Tổng điểm 4–17 =====
              "sum_4": "TỔNG 4",
              "sum_5": "TỔNG 5",
              "sum_6": "TỔNG 6",
              "sum_7": "TỔNG 7",
              "sum_8": "TỔNG 8",
              "sum_9": "TỔNG 9",
              "sum_10": "TỔNG 10",
              "sum_11": "TỔNG 11",
              "sum_12": "TỔNG 12",
              "sum_13": "TỔNG 13",
              "sum_14": "TỔNG 14",
              "sum_15": "TỔNG 15",
              "sum_16": "TỔNG 16",
              "sum_17": "TỔNG 17",

              // ===== Triple =====
              "triple_any": "BỘ BA BẤT KỲ",
              "triple_1": "BỘ BA 1",
              "triple_2": "BỘ BA 2",
              "triple_3": "BỘ BA 3",
              "triple_4": "BỘ BA 4",
              "triple_5": "BỘ BA 5",
              "triple_6": "BỘ BA 6",

              // ===== Double =====
              "double_1": "BỘ ĐÔI 1",
              "double_2": "BỘ ĐÔI 2",
              "double_3": "BỘ ĐÔI 3",
              "double_4": "BỘ ĐÔI 4",
              "double_5": "BỘ ĐÔI 5",
              "double_6": "BỘ ĐÔI 6",

              // ===== Single =====
              "single_1": "MẶT 1",
              "single_2": "MẶT 2",
              "single_3": "MẶT 3",
              "single_4": "MẶT 4",
              "single_5": "MẶT 5",
              "single_6": "MẶT 6",

              // ===== Pair =====
              "pair_1_2": "CẶP 1-2",
              "pair_1_3": "CẶP 1-3",
              "pair_1_4": "CẶP 1-4",
              "pair_1_5": "CẶP 1-5",
              "pair_1_6": "CẶP 1-6",
              "pair_2_3": "CẶP 2-3",
              "pair_2_4": "CẶP 2-4",
              "pair_2_5": "CẶP 2-5",
              "pair_2_6": "CẶP 2-6",
              "pair_3_4": "CẶP 3-4",
              "pair_3_5": "CẶP 3-5",
              "pair_3_6": "CẶP 3-6",
              "pair_4_5": "CẶP 4-5",
              "pair_4_6": "CẶP 4-6",
              "pair_5_6": "CẶP 5-6"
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
       getSicboWinningDoors,
       sortArrByTimeAsc,
       filterNonBotBetOrder,
       botCreateBet,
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
};
