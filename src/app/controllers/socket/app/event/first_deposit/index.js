const ActionLocker = require("@Utils/actionLocker");
const { AppEventFirstDepositModel } = require("@Models/app/event/first_deposit/event_first_deposit.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");

const get_data_progress = async (socket) => {
       let STATUS_JOIN = false;
       let FIRST_DEPOSIT_AMOUNT = 0;
       let REWARD_AMOUNT = 0;
       let TOTAL_PLAY_AMOUNT = 0;
       let TOTAL_TARGET_AMOUNT = 0;
       let IS_RECEIVE_REWARD = false;
       let STATUS_RECEIVE_REWARD = false;
       let PERCENT_REACHED = 0;
       let EXPIRED_TIME = null;
       let IS_EXPIRED = false;

       const regFirstDeposit = await AppEventFirstDepositModel.findOne({ where: { uid: socket.UID } });
       if (regFirstDeposit) {
              STATUS_JOIN = true;
              FIRST_DEPOSIT_AMOUNT = regFirstDeposit.depositAmount;
              REWARD_AMOUNT = regFirstDeposit.rewardAmount;
              TOTAL_PLAY_AMOUNT = regFirstDeposit.totalBettingAmount;
              TOTAL_TARGET_AMOUNT = regFirstDeposit.targetAmount;
              IS_RECEIVE_REWARD = regFirstDeposit.isReceiveReward;
              STATUS_RECEIVE_REWARD = regFirstDeposit.isCanReceiveReward;
              PERCENT_REACHED = UTIL.calculatePercentReached(regFirstDeposit.totalBettingAmount, regFirstDeposit.targetAmount);
              EXPIRED_TIME = regFirstDeposit.expiredTime;
              IS_EXPIRED = OS_TIME(regFirstDeposit.expiredTime).valueOf() < OS_TIME().valueOf();
       }

       const data_progress = {
              status_join: STATUS_JOIN,
              first_deposit_amount: FIRST_DEPOSIT_AMOUNT,
              reward_amount: REWARD_AMOUNT,
              total_play_amount: TOTAL_PLAY_AMOUNT,
              total_target_amount: TOTAL_TARGET_AMOUNT,
              is_receive_reward: IS_RECEIVE_REWARD,
              status_receive_reward: STATUS_RECEIVE_REWARD,
              percent_reached: PERCENT_REACHED,
              expired_time: EXPIRED_TIME,
              is_expired: IS_EXPIRED,
       };

       socket.red(SOCKET_RESP_DATA(SOCKET_EVENT.EVENT, {
              first_deposit: data_progress,
       }));
}

const receive_reward = async (socket) => {
       const lockAction = {
              key: `event:user:first_deposit:receive_reward:${socket.UID}`,
              time: 1000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {

                     const user = await AppUserModel.findOne({ where: { id: socket.UID } });
                     if (!user) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Người dùng không tồn tại!",
                                   },
                            }),
                     );

                     const regFirstDeposit = await AppEventFirstDepositModel.findOne({ where: { uid: socket.UID } });
                     if (!regFirstDeposit) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn chưa tham gia sự kiện này!",
                                   },
                            }),
                     );

                     if (regFirstDeposit.isReceiveReward) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn đã nhận thưởng sự kiện này rồi!",
                                   },
                            }),
                     );

                     if (!regFirstDeposit.isCanReceiveReward) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn chưa hoàn thành sự kiện này!",
                                   },
                            }),
                     );

                     if (regFirstDeposit.event_status == AppEventFirstDepositModel.EVENT_STATUS_ENUM.INACTIVE) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn bị từ chối nhận thưởng!",
                                   },
                            }),
                     );

                     if (OS_TIME(regFirstDeposit.expiredTime).valueOf() < OS_TIME().valueOf()) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Sự kiện đã hết hạn!",
                                   },
                            }),
                     );

                     // nếu đã đạt được mốc thưởng thì cập nhật lại các thông số
                     regFirstDeposit.isCanReceiveReward = true;
                     regFirstDeposit.isReceiveReward = true;
                     await regFirstDeposit.save();

                     // cập nhật số dư
                     const before_balance = user.balance;
                     user.balance += regFirstDeposit.rewardAmount;
                     await user.save();
                     const after_balance = user.balance;

                     // log sự kiện
                     await AppUserBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            user.id,
                            user.username,
                            AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                            AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.EVENT_RECEIVE_REWARD_FIRST_DEPOSIT,
                            null,
                            null,
                            null,
                            null,
                            regFirstDeposit.rewardAmount,
                            before_balance,
                            after_balance,
                            `Nhận thưởng sự kiện nạp lần đầu ${UTIL.numberWithCommas(regFirstDeposit.rewardAmount)}`,
                     );

                     // gửi cập nhật tiến trình sự kiện
                     await get_data_progress(socket);

                     // gửi thông báo nhận thưởng
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: `Bạn nhận được thưởng ${UTIL.numberWithCommas(regFirstDeposit.rewardAmount)}`,
                                   },
                            }),
                     );
              },
              lockAction.time,
              false,
       ); // Lock 300ms

       if (!actionHandle) return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                     notify_type: "common",
                     notify_data: {
                            type: "error",
                            message: "Bạn thao tác quá nhanh!",
                     },
              }),
       );
}

module.exports = {
       onData: (socket, data) => {
              if (data?.get_data_progress) get_data_progress(socket);
              if (data?.receive_reward) receive_reward(socket);
       },
}
