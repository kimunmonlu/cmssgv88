const { Op } = require("sequelize");
const ActionLocker = require("@Utils/actionLocker");
const { AppEventMilestoneDepositModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit.model");
const { AppEventMilestoneDepositProgressModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit_progress.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
// const EventService = require("@Services/event/event.service");
const EVENT_MILESTONE_DEPOSIT_CONST = require("@Utils/contanst/event/milestone_deposit");
const { AppSettingModel } = require("@Models/setting/setting.model");

const get_data_progress = async (socket) => {

       // lấy cấu hình hiện tại
       const getConfigFromDB = async () => {
              const [
                     reward_for_500000,
                     reward_for_1000000,
                     reward_for_3000000,
                     reward_for_5000000,
                     reward_for_10000000,
              ] = await Promise.all([
                     AppSettingModel.getConfigFromDB("event_milestone_reward_for_500000"),
                     AppSettingModel.getConfigFromDB("event_milestone_reward_for_1000000"),
                     AppSettingModel.getConfigFromDB("event_milestone_reward_for_3000000"),
                     AppSettingModel.getConfigFromDB("event_milestone_reward_for_5000000"),
                     AppSettingModel.getConfigFromDB("event_milestone_reward_for_10000000"),
              ]);
              return {
                     reward_for_500000: Number(reward_for_500000?.value) || 0, // thưởng cho mốc 500000
                     reward_for_1000000: Number(reward_for_1000000?.value) || 0, // thưởng cho mốc 1000000
                     reward_for_3000000: Number(reward_for_3000000?.value) || 0, // thưởng cho mốc 3000000
                     reward_for_5000000: Number(reward_for_5000000?.value) || 0, // thưởng cho mốc 5000000
                     reward_for_10000000: Number(reward_for_10000000?.value) || 0, // thưởng cho mốc 10000000
              };
       };

       // lấy cấu hình từ database
       const config_MilestoneDeposit = await getConfigFromDB();

       // | Mốc | Tổng nạp      | Thưởng      | Vòng cược yêu cầu    |
       // |-----|---------------|-------------|----------------------|
       // | 1   | 500.000 VNĐ   | 79.000 VNĐ  | 5.000.000 VNĐ (x10)  |
       // | 2   | 1.000.000 VNĐ | 179.000 VNĐ | 15.000.000 VNĐ (x15) |
       // | 3   | 3.000.000 VNĐ | 555.000 VNĐ | 45.000.000 VNĐ (x45) |
       // | 4   | 5.000.000 VNĐ | 799.000 VNĐ | 95.000.000 VNĐ (x95) |
       // | 5   | 10.000.000 VNĐ| 1.555.000 VNĐ| 195.000.000 VNĐ (x195) |

       // requiredBettingAmount phải đúng từng mốc như bảng yêu cầu
       const milestoneLevels = EVENT_MILESTONE_DEPOSIT_CONST.MILESTONE_LEVELS;
       // milestoneLevels đang reward_amount = 0 hết, cần thay reward_amount theo config_MilestoneDeposit
       milestoneLevels[0].reward_amount = config_MilestoneDeposit.reward_for_500000;
       milestoneLevels[1].reward_amount = config_MilestoneDeposit.reward_for_1000000;
       milestoneLevels[2].reward_amount = config_MilestoneDeposit.reward_for_3000000;
       milestoneLevels[3].reward_amount = config_MilestoneDeposit.reward_for_5000000;
       milestoneLevels[4].reward_amount = config_MilestoneDeposit.reward_for_10000000;


       // Lấy thông tin tiến trình để render cho client
       let STATUS_JOIN = false;
       let TOTAL_DEPOSIT_AMOUNT = 0;
       let TOTAL_REWARD_RECEIVED = 0;
       let TOTAL_BETTING_AMOUNT = 0;
       let MILESTONES_AMOUNT = [500000, 1000000, 3000000, 5000000, 10000000];
       let CURRENT_MILESTONE = 0;
       let PROGRESS_BET_AMOUNT = 195000000;
       let milestones_progress = [];
       let PERCENT_REACHED = 0;

       const weekStart = OS_TIME().utcOffset(7).startOf('week').toDate();

       // Lấy thông tin sự kiện nạp mốc tuần này của user
       const regMilestoneDeposit = await AppEventMilestoneDepositModel.findOne({ where: { uid: socket.UID, weekStart: weekStart } });

       if (regMilestoneDeposit) {
              STATUS_JOIN = true;
              TOTAL_DEPOSIT_AMOUNT = regMilestoneDeposit.totalDepositAmount || 0;
              TOTAL_REWARD_RECEIVED = regMilestoneDeposit.totalRewardReceived || 0;
              TOTAL_BETTING_AMOUNT = regMilestoneDeposit.totalBettingAmount || 0;
              CURRENT_MILESTONE = regMilestoneDeposit.currentMilestone || 0;
              PERCENT_REACHED = UTIL.calculatePercentReached(TOTAL_BETTING_AMOUNT, PROGRESS_BET_AMOUNT);
       }

       // Lấy tiến trình từng mốc
       // Tối ưu: lấy tất cả progress của các mốc bằng 1 câu query với OP.in, sau đó map ra milestones_progress
       if (regMilestoneDeposit) {
              const progresses = await AppEventMilestoneDepositProgressModel.findAll({
                     where: {
                            uid: socket.UID,
                            milestoneDepositId: regMilestoneDeposit.id,
                            milestoneAmount: { [Op.in]: MILESTONES_AMOUNT }
                     }
              });
              // Tạo map để tra cứu nhanh
              const progressMap = {};
              for (let p of progresses) {
                     progressMap[Number(p.milestoneAmount)] = p;
              }
              for (let milestoneAmount of MILESTONES_AMOUNT) {
                     const progress = progressMap[milestoneAmount];
                     milestones_progress.push({
                            milestone_amount: milestoneAmount,
                            required_betting_amount: progress ? progress.requiredBettingAmount : 0,
                            reward_amount: progress ? progress.rewardAmount : 0,
                            is_received: progress ? !!progress.isReceived : false,
                            received_time: progress ? progress.receivedTime : null,
                            event_status: progress ? progress.event_status : AppEventMilestoneDepositProgressModel.EVENT_STATUS_ENUM.ACTIVE,
                     });
              }
       } else {
              // Nếu chưa đăng ký event thì trả về mặc định
              for (let milestoneAmount of MILESTONES_AMOUNT) {
                     milestones_progress.push({
                            milestone_amount: milestoneAmount,
                            required_betting_amount: milestoneLevels.find(m => m.milestone_amount === milestoneAmount).required_bet,
                            reward_amount: milestoneLevels.find(m => m.milestone_amount === milestoneAmount).reward_amount,
                            is_received: false,
                            received_time: null,
                            event_status: AppEventMilestoneDepositProgressModel.EVENT_STATUS_ENUM.ACTIVE,
                     });
              }
       }

       const data_progress = {
              status_join: STATUS_JOIN,
              total_deposit_amount: TOTAL_DEPOSIT_AMOUNT,
              total_reward_received: TOTAL_REWARD_RECEIVED,
              milestones: milestones_progress,
              total_betting_amount: TOTAL_BETTING_AMOUNT,
              current_milestone: CURRENT_MILESTONE,
              progress_bet_amount: PROGRESS_BET_AMOUNT,
              percent_reached: PERCENT_REACHED,
       };

       return socket.red(SOCKET_RESP_DATA(SOCKET_EVENT.EVENT, {
              milestone_deposit: data_progress,
       }));
}

const receive_reward = async (socket, data) => {
       const milestoneAmount = data.milestone_amount >> 0; // lấy số tiền mốc này
       const milestoneAlllow = [500000, 1000000, 3000000, 5000000, 10000000]; // lấy các mốc được phép nhận thưởng

       // kiểm tra mốc này có trong danh sách mốc được phép nhận thưởng không
       const isAllowReceiveReward = milestoneAlllow.includes(milestoneAmount);
       if (!isAllowReceiveReward) return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                     notify_type: "common",
                     notify_data: {
                            type: "error",
                            message: "Dữ liệu không hợp lệ!",
                     },
              }));

       const lockAction = {
              key: `event:user:milestone_deposit:receive_reward:${socket.UID}`,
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

                     // lấy tuần hiện tại
                     const weekStart = OS_TIME().utcOffset(7).startOf('week').toDate();

                     // lấy sự kiện nạp tiền tuần này của người chơi
                     const regMilestoneDeposit = await AppEventMilestoneDepositModel.findOne({ where: { uid: socket.UID, weekStart: weekStart } });
                     if (!regMilestoneDeposit) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn chưa nạp tiền trong tuần này!",
                                   },
                            }),
                     );

                     // lấy tiến trình nhận thưởng của người chơi
                     const regMilestoneDepositProgress = await AppEventMilestoneDepositProgressModel.findOne({
                            where: {
                                   uid: socket.UID,
                                   milestoneDepositId: regMilestoneDeposit.id,
                                   milestoneAmount: milestoneAmount,
                            }
                     });

                     // kiểm tra mốc thưởng này có tồn tại không
                     if (!regMilestoneDepositProgress) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Không tìm thấy mốc thưởng này!",
                                   },
                            }),
                     );

                     // kiểm tra mốc thưởng này đã nhận thưởng chưa
                     if (regMilestoneDepositProgress.isReceived) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn đã nhận thưởng mốc này rồi!",
                                   },
                            }),
                     );

                     // kiểm tra người chơi có đủ vòng cược để nhận thưởng không
                     if (regMilestoneDepositProgress.requiredBettingAmount > regMilestoneDeposit.totalBettingAmount) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn chưa chơi đủ vòng cược để nhận thưởng!",
                                   },
                            }),
                     );

                     if (regMilestoneDepositProgress.event_status == AppEventMilestoneDepositProgressModel.EVENT_STATUS_ENUM.INACTIVE) return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn bị từ chối nhận thưởng!",
                                   },
                            }),
                     );

                     // cập nhật lại tiến trình nhận thưởng
                     regMilestoneDepositProgress.isReceived = true;
                     regMilestoneDepositProgress.receivedTime = OS_TIME().toDate();
                     // cập nhật lại tổng tiền đã nhận của tuần
                     regMilestoneDeposit.totalRewardReceived += regMilestoneDepositProgress.rewardAmount;

                     await Promise.all([
                            regMilestoneDepositProgress.save(), // lưu lại
                            regMilestoneDeposit.save(), // lưu lại
                     ]);


                     // cập nhật số dư
                     const before_balance = user.balance;
                     user.balance += regMilestoneDepositProgress.rewardAmount;
                     await user.save();
                     const after_balance = user.balance;

                     // log sự kiện
                     await AppUserBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            user.id,
                            user.username,
                            AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                            AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.EVENT_RECEIVE_REWARD_MILESTONE_DEPOSIT,
                            null,
                            null,
                            null,
                            null,
                            regMilestoneDepositProgress.rewardAmount,
                            before_balance,
                            after_balance,
                            `Nhận thưởng sự kiện mốc nạp [${milestoneAmount}] nhận ${UTIL.numberWithCommas(regMilestoneDepositProgress.rewardAmount)}`,
                     );

                     // gửi cập nhật tiến trình sự kiện
                     await get_data_progress(socket);

                     // gửi thông báo nhận thưởng
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: `Bạn nhận được thưởng ${UTIL.numberWithCommas(regMilestoneDepositProgress.rewardAmount)}`,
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
              if (data?.receive_reward) receive_reward(socket, data.receive_reward);
       },
}
