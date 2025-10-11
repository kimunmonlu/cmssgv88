const { Op } = require("sequelize");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaRatioConfigModel } = require("@Models/game/xocdia/xocdia_ratio_config.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { GameSicboRatioConfigModel } = require("@Models/game/sicbo/sicbo_ratio_config.model");
const { GAME_NAME } = require("@Utils/contanst/game");
const DATE_FORMAT = "DD-MM-YYYY";

const GetListXocdia = async (socket, data) => {
       const { room_code, state_time } = data;
       const { from, to } = data.time;
       if (!state_time) return;
       if (!OS_TIME(from, DATE_FORMAT, true).isValid() || !OS_TIME(to, DATE_FORMAT, true).isValid()) return;

       // Filters
       const match = {};
       match.uid = socket.UID;
       if (room_code) match.room_code = room_code;
       match.createdAt = {
              [Op.between]: [
                     OS_TIME(from, DATE_FORMAT).startOf("day").format(),
                     OS_TIME(to, DATE_FORMAT).endOf("day").format(),
              ],
       };
       match.paid = GameXocdiaBetOrderModel.PAID_ENUM.TRUE;

       const listBet = await GameXocdiaBetOrderModel.findAll({
              where: match,
              attributes: { exclude: ["deletedAt", "paid", "uid"] },
              order: [["createdAt", "ASC"]],
       });
       const listBetWithoutData = await Promise.all(
              listBet.map(async (bet) => {
                     const plainItem = bet.get({ plain: true });
                     const session_data = await GameXocdiaSessionModel.findOne({
                            where: {
                                   room_code: bet.room_code,
                                   session: bet.session,
                            },
                            attributes: ["result", "createdAt"],
                     });
                     return {
                            ...plainItem,
                            fee: plainItem.total_fee,
                            session_result: session_data.result,
                            session_time: session_data.createdAt,
                     };
              }),
       );

       // console.log(JSON.stringify(listBetWithoutData, null, 2));

       let TOTAL_BET = 0,
              TOTAL_REFURN = 0,
              TOTAL_WIN = 0,
              TOTAL_LOSE = 0,
              TOTAL_FEE = 0,
              TOTAL_WIN_REAL = 0;

       const transform_result = {};
       listBetWithoutData.forEach((item) => {
              const date = OS_TIME(item.createdAt).format(DATE_FORMAT);

              // Kiểm tra và khởi tạo ngày nếu chưa có trong transform_result
              if (!transform_result[date]) {
                     transform_result[date] = {
                            bet: [],
                            sum: {
                                   total_bet: 0,
                                   total_refurn: 0,
                                   total_win: 0,
                                   total_lose: 0,
                                   total_fee: 0,
                                   total_win_real: 0,
                            },
                     };
              }

              // Kiểm tra xem session đã có trong "bet" hay chưa, nếu chưa thì thêm mới
              let sessionBet = transform_result[date]["bet"].find((bet) => bet.session === item.session);

              if (!sessionBet) {
                     // Nếu chưa có session này, tạo mới đối tượng sessionBet
                     sessionBet = {
                            session: item.session,
                            session_data: {
                                   session_time: item.session_time,
                                   session_result: item.session_result,
                            },
                            data_bet: [],
                     };
                     transform_result[date]["bet"].push(sessionBet);
              }

              // Thêm thông tin cá cược vào data_bet của session tương ứng
              sessionBet.data_bet.push(item);

              // Cập nhật tổng số liệu của session
              sessionBet.sum = sessionBet.sum || {
                     total_bet: 0,
                     total_refurn: 0,
                     total_win: 0,
                     total_lose: 0,
                     total_fee: 0,
                     total_win_real: 0,
              };
              sessionBet.sum.total_bet += item.total_bet;
              sessionBet.sum.total_refurn += item.total_refurn;
              sessionBet.sum.total_win += item.total_win;
              sessionBet.sum.total_lose += item.total_lose;
              sessionBet.sum.total_fee += item.fee;
              sessionBet.sum.total_win_real += item.total_win_real;

              // Cập nhật tổng số liệu của ngày
              transform_result[date]["sum"].total_bet += item.total_bet;
              transform_result[date]["sum"].total_refurn += item.total_refurn;
              transform_result[date]["sum"].total_win += item.total_win;
              transform_result[date]["sum"].total_lose += item.total_lose;
              transform_result[date]["sum"].total_fee += item.fee;
              transform_result[date]["sum"].total_win_real += item.total_win_real;
              // Cập nhật tổng số liệu chung
              TOTAL_BET += item.total_bet;
              TOTAL_REFURN += item.total_refurn;
              TOTAL_WIN += item.total_win;
              TOTAL_LOSE += item.total_lose;
              TOTAL_FEE += item.fee;
              TOTAL_WIN_REAL += item.total_win_real;
       });

       // Sắp xếp lại mảng "bet" theo session
       for (let date in transform_result) transform_result[date]["bet"].sort((a, b) => a.session - b.session); // Sắp xếp theo session

       return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.HISTORY_BET, {
                     get_history_bet: {
                            xocdia: {
                                   time: { from, to },
                                   state_time,
                                   data: transform_result,
                                   sum: {
                                          total_bet: TOTAL_BET,
                                          total_refurn: TOTAL_REFURN,
                                          total_win: TOTAL_WIN,
                                          total_lose: TOTAL_LOSE,
                                          total_fee: TOTAL_FEE,
                                          total_win_real: TOTAL_WIN_REAL,
                                   },
                            }
                     },
              }),
       );
};

const GetListSicbo = async (socket, data) => {
       const { room_code, state_time } = data;
       const { from, to } = data.time;
       if (!state_time) return;
       if (!OS_TIME(from, DATE_FORMAT, true).isValid() || !OS_TIME(to, DATE_FORMAT, true).isValid()) return;

       // Filters
       const match = {};
       match.uid = socket.UID;
       if (room_code) match.room_code = room_code;
       match.createdAt = {
              [Op.between]: [
                     OS_TIME(from, DATE_FORMAT).startOf("day").format(),
                     OS_TIME(to, DATE_FORMAT).endOf("day").format(),
              ],
       };
       match.paid = GameSicboBetOrderModel.PAID_ENUM.TRUE;

       const listBet = await GameSicboBetOrderModel.findAll({
              where: match,
              attributes: { exclude: ["deletedAt", "paid", "uid"] },
              order: [["createdAt", "ASC"]],
       });

       const listBetWithoutData = await Promise.all(
              listBet.map(async (bet) => {
                     const plainItem = bet.get({ plain: true });
                     const session_data = await GameSicboSessionModel.findOne({
                            where: { room_code: bet.room_code, session: bet.session },
                            attributes: ["result", "createdAt"],
                     });
                     return {
                            ...plainItem,
                            fee: plainItem.total_fee,
                            session_result: session_data.result,
                            session_time: session_data.createdAt,
                     };
              }),
       );

       // console.log(JSON.stringify(listBetWithoutData, null, 2));


       let TOTAL_BET = 0,
              TOTAL_REFURN = 0,
              TOTAL_WIN = 0,
              TOTAL_LOSE = 0,
              TOTAL_FEE = 0,
              TOTAL_WIN_REAL = 0;

       const transform_result = {};
       listBetWithoutData.forEach((item) => {
              const date = OS_TIME(item.createdAt).format(DATE_FORMAT);

              // Kiểm tra và khởi tạo ngày nếu chưa có trong transform_result
              if (!transform_result[date]) {
                     transform_result[date] = {
                            bet: [],
                            sum: {
                                   total_bet: 0,
                                   total_refurn: 0,
                                   total_win: 0,
                                   total_lose: 0,
                                   total_fee: 0,
                                   total_win_real: 0,
                            },
                     };
              }

              // Kiểm tra xem session đã có trong "bet" hay chưa, nếu chưa thì thêm mới
              let sessionBet = transform_result[date]["bet"].find((bet) => bet.session === item.session);

              if (!sessionBet) {
                     // Nếu chưa có session này, tạo mới đối tượng sessionBet
                     sessionBet = {
                            session: item.session,
                            session_data: {
                                   session_time: item.session_time,
                                   session_result: item.session_result,
                            },
                            data_bet: [],
                     };
                     transform_result[date]["bet"].push(sessionBet);
              }

              // Thêm thông tin cá cược vào data_bet của session tương ứng
              sessionBet.data_bet.push(item);

              // Cập nhật tổng số liệu của session
              sessionBet.sum = sessionBet.sum || {
                     total_bet: 0,
                     total_refurn: 0,
                     total_win: 0,
                     total_lose: 0,
                     total_fee: 0,
                     total_win_real: 0,
              };
              sessionBet.sum.total_bet += item.total_bet;
              sessionBet.sum.total_refurn += item.total_refurn;
              sessionBet.sum.total_win += item.total_win;
              sessionBet.sum.total_lose += item.total_lose;
              sessionBet.sum.total_fee += item.fee;
              sessionBet.sum.total_win_real += item.total_win_real;

              // Cập nhật tổng số liệu của ngày
              transform_result[date]["sum"].total_bet += item.total_bet;
              transform_result[date]["sum"].total_refurn += item.total_refurn;
              transform_result[date]["sum"].total_win += item.total_win;
              transform_result[date]["sum"].total_lose += item.total_lose;
              transform_result[date]["sum"].total_fee += item.fee;
              transform_result[date]["sum"].total_win_real += item.total_win_real;
              // Cập nhật tổng số liệu chung
              TOTAL_BET += item.total_bet;
              TOTAL_REFURN += item.total_refurn;
              TOTAL_WIN += item.total_win;
              TOTAL_LOSE += item.total_lose;
              TOTAL_FEE += item.fee;
              TOTAL_WIN_REAL += item.total_win_real;
       });

       // Sắp xếp lại mảng "bet" theo session
       for (let date in transform_result) transform_result[date]["bet"].sort((a, b) => a.session - b.session); // Sắp xếp theo session


       return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.HISTORY_BET, {
                     get_history_bet: {
                            sicbo: {
                                   time: { from, to },
                                   state_time,
                                   data: transform_result,
                                   sum: {
                                          total_bet: TOTAL_BET,
                                          total_refurn: TOTAL_REFURN,
                                          total_win: TOTAL_WIN,
                                          total_lose: TOTAL_LOSE,
                                          total_fee: TOTAL_FEE,
                                          total_win_real: TOTAL_WIN_REAL,
                                   },
                            }
                     },
              }),
       );
};

const GetList = (socket, data) => {
       const { game, time } = data;
       if (!game || !time || !time.from || !time.to) return;
       if (game === GAME_NAME.XOCDIA) {
              GetListXocdia(socket, data);
       }
       if (game === GAME_NAME.SICBO) {
              GetListSicbo(socket, data);
       }
};

module.exports = {
       onData: (socket, data) => {
              if (data?.get_list) GetList(socket, data.get_list);
       },
};
