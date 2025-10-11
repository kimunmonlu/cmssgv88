const { Op, fn, col } = require("sequelize");
const { AppEventFirstDepositModel } = require("@Models/app/event/first_deposit/event_first_deposit.model");
// const { AppUserModel } = require("@Models/app/user/user.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { AppSettingModel } = require("@Models/setting/setting.model");
const { AppEventMilestoneDepositModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit.model");
const { AppEventMilestoneDepositProgressModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit_progress.model");
const EVENT_MILESTONE_DEPOSIT_CONST = require("@Utils/contanst/event/milestone_deposit");
const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");

module.exports = {
       /**
        * Tìm mốc gần nhất đã đạt được theo tổng nạp
        * @param {number} totalDeposit - Tổng số tiền đã nạp
        * @returns {number|null} - Mốc gần nhất hoặc null nếu chưa đạt mốc nào
        */
       getNearestMilestone: (totalDeposit) => {
              const MILESTONES = [500000, 1000000, 3000000, 5000000, 10000000];
              // Lọc ra các mốc mà người chơi đã đạt
              const achieved = MILESTONES.filter(m => totalDeposit >= m);
              // Nếu chưa đạt mốc nào, trả về null
              if (achieved.length === 0) return null;
              // Mốc lớn nhất trong số đã đạt là mốc gần nhất
              return Math.max(...achieved);
              // Ví dụ
              // console.log(getNearestMilestone(200000));    // null
              // console.log(getNearestMilestone(800000));    // 500000
              // console.log(getNearestMilestone(4000000));   // 3000000
              // console.log(getNearestMilestone(15000000));  // 10000000
       },

       //=== HOOKS PAYMENT TRANSACTION ===//
       EventPaymentHook: async (user, transaction) => {
              if (!user || !transaction) return;
              // đăng ký sự kiện nạp lần đầu nếu là lần đầu nạp tiền
              if (transaction.is_first) module.exports.RegEventFirstDeposit(user, transaction);
              // đăng ký hoặc cập nhật sự kiện mốc nạp
              module.exports.RegEventMilestoneDeposit(user, transaction);
       },
       //=== Đăng ký sự kiện mốc nạp ===//
       RegEventMilestoneDeposit: async (user, transaction) => {
              // kiểm tra loại giao dịch phải là nạp tiền
              if (transaction.transaction_type !== AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT) return;

              const getConfigFromDB_MilestoneDeposit = async () => {
                     const [
                            event_status,
                            min_deposit_amount,
                            betting_round_required,
                            reward_for_500000,
                            reward_for_1000000,
                            reward_for_3000000,
                            reward_for_5000000,
                            reward_for_10000000,
                     ] = await Promise.all([
                            AppSettingModel.getConfigFromDB("event_milestone_deposit_status"),
                            AppSettingModel.getConfigFromDB("event_milestone_deposit_min_deposit_amount"),
                            AppSettingModel.getConfigFromDB("event_milestone_deposit_betting_round_required"),
                            AppSettingModel.getConfigFromDB("event_milestone_reward_for_500000"),
                            AppSettingModel.getConfigFromDB("event_milestone_reward_for_1000000"),
                            AppSettingModel.getConfigFromDB("event_milestone_reward_for_3000000"),
                            AppSettingModel.getConfigFromDB("event_milestone_reward_for_5000000"),
                            AppSettingModel.getConfigFromDB("event_milestone_reward_for_10000000"),
                     ]);
                     return {
                            event_status: (event_status?.value == "1") ? true : false, // trạng thái nhận sự kiện (có cho phép kích hoạt khi nạp lần đầu hay không)
                            min_deposit_amount: Number(min_deposit_amount?.value) || 0, // số tiền nạp tối thiểu để đăng ký sự kiện
                            betting_round_required: Number(betting_round_required?.value) || 10, // số vòng cược tối thiểu để nhận thưởng,
                            reward_for_500000: Number(reward_for_500000?.value) || 0, // thưởng cho mốc 500000
                            reward_for_1000000: Number(reward_for_1000000?.value) || 0, // thưởng cho mốc 1000000
                            reward_for_3000000: Number(reward_for_3000000?.value) || 0, // thưởng cho mốc 3000000
                            reward_for_5000000: Number(reward_for_5000000?.value) || 0, // thưởng cho mốc 5000000
                            reward_for_10000000: Number(reward_for_10000000?.value) || 0, // thưởng cho mốc 10000000
                     };
              };

              // lấy cấu hình từ database
              const config_MilestoneDeposit = await getConfigFromDB_MilestoneDeposit();

              // kiểm tra trạng thái sự kiện và số tiền nạp tối thiểu
              if (!config_MilestoneDeposit.event_status) return;
              if (transaction.actAmount < config_MilestoneDeposit.min_deposit_amount) return;


              // Lấy tuần hiện tại
              const startOfWeek = OS_TIME().utcOffset(7).startOf('week').toDate();

              // kiểm tra milestone_deposit tồn tại cho tuần hiện tại
              let milestone = await AppEventMilestoneDepositModel.findOne({
                     where: {
                            uid: user.id,
                            weekStart: startOfWeek
                     }
              });

              if (!milestone) {
                     // Nếu chưa có → tạo mới milestone_deposit
                     milestone = await AppEventMilestoneDepositModel.create({
                            uid: user.id,
                            username: user.username,
                            totalDepositAmount: transaction.actAmount,
                            currentMilestone: module.exports.getNearestMilestone(transaction.actAmount),
                            totalBettingAmount: 0, // sẽ được cập nhật khi người chơi cược
                            totalRewardReceived: 0, // sẽ được cập nhật khi người chơi nhận thưởng
                            event_status: AppEventMilestoneDepositModel.EVENT_STATUS_ENUM.ACTIVE,
                            weekStart: startOfWeek
                     });

                     // Tạo các milestone_process tương ứng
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


                     // tạo các milestone_process tương ứng
                     await Promise.all(
                            milestoneLevels.map(milestoneLevel =>
                                   AppEventMilestoneDepositProgressModel.create({
                                          uid: user.id,
                                          username: user.username,
                                          milestoneDepositId: milestone.id,
                                          milestoneAmount: milestoneLevel.milestone_amount,
                                          requiredBettingAmount: milestoneLevel.required_bet,
                                          rewardAmount: milestoneLevel.reward_amount,
                                          isReceived: false,
                                          receivedTime: null,
                                          event_status: AppEventMilestoneDepositProgressModel.EVENT_STATUS_ENUM.ACTIVE,
                                   })
                            )
                     );
              } else {
                     // Nếu milestone đã tồn tại, cập nhật tổng tiền nạp và milestone hiện tại
                     await milestone.increment('totalDepositAmount', { by: transaction.actAmount });

                     // Cập nhật currentMilestone nếu cần
                     const newTotalDeposit = milestone.totalDepositAmount + transaction.actAmount;
                     if (newTotalDeposit > milestone.currentMilestone) {
                            milestone.currentMilestone = module.exports.getNearestMilestone(newTotalDeposit);
                            await milestone.save();
                     }
              }

       },
       //=== Đăng ký sự kiện nạp lần đầu ===//
       RegEventFirstDeposit: async (user, transaction) => {
              // kiểm tra loại giao dịch phải là nạp tiền
              if (transaction.transaction_type !== AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT) return;

              // Hàm lấy config từ DB, chỉ dùng trong hàm này
              const getConfigFromDB = async () => {
                     const [
                            event_status,
                            min_deposit_amount,
                            reward_multiplier,
                            betting_round_required,
                            expired_time,
                     ] = await Promise.all([
                            AppSettingModel.getConfigFromDB("event_first_deposit_status"),
                            AppSettingModel.getConfigFromDB("event_first_deposit_min_deposit_amount"),
                            AppSettingModel.getConfigFromDB("event_first_deposit_reward_multiplier"),
                            AppSettingModel.getConfigFromDB("event_first_deposit_betting_round_required"),
                            AppSettingModel.getConfigFromDB("event_first_deposit_expired_time"),
                     ]);

                     return {
                            event_status: (event_status?.value == "1") ? true : false,
                            min_deposit_amount: Number(min_deposit_amount?.value) || 0,
                            reward_multiplier: Number(reward_multiplier?.value) || 2,
                            betting_round_required: Number(betting_round_required?.value) || 10,
                            expired_time: Number(expired_time?.value) || 30,
                     };
              };

              // lấy cấu hình từ database
              const config_FirstDeposit = await getConfigFromDB();

              // kiểm tra trạng thái sự kiện và số tiền nạp tối thiểu
              if (!config_FirstDeposit.event_status) return;
              if (transaction.actAmount < config_FirstDeposit.min_deposit_amount) return;

              // kiểm tra user đã đăng ký sự kiện chưa
              const event = await AppEventFirstDepositModel.findOne({ where: { uid: user.id } });
              if (event) return;

              // Tính toán các thông số sự kiện
              const depositAmount = transaction.actAmount || 0;
              const bettingRoundRequired = config_FirstDeposit.betting_round_required || 0;
              const rewardAmount = depositAmount * (config_FirstDeposit.reward_multiplier - 1) || 0;
              const targetAmount = depositAmount * bettingRoundRequired || 0;
              const expiredTime = OS_TIME().add(config_FirstDeposit.expired_time || 0, 'days').toDate();

              const data_RegEvent = {
                     uid: user.id,
                     username: user.username,
                     transaction_id: transaction.transaction_id,
                     depositAmount,
                     rewardAmount,
                     bettingRoundRequired,
                     targetAmount,
                     expiredTime
              }

              // tạo đăng ký sự kiện
              const event_reg = await AppEventFirstDepositModel.create(data_RegEvent);

              let titleInbox = `<color=#ffe600><b>Tham gia sự kiện x2 nạp lần đầu thành công.</b></color>`;
              let contentInbox = `<color=#ffe600><b>Tham gia sự kiện X2 nạp lần đầu thành công</b></color>\n\nChúc mừng quý khách đã nạp thành công <color=#ffffff><b>${UTIL.numberWithCommas(depositAmount)}</b></color> trong lần đầu trải nghiệm trò chơi.\n\nQuý khách sẽ nhận được phần thưởng <color=#ffffff><b>${UTIL.numberWithCommas(rewardAmount)}</b></color> khi hoàn thành 100% tiến trình trong phần sự kiện.\n\nQuý khách có thể tiếp tục nạp thêm để được tham gia các sự kiện khác cùng lúc.\n\nXin cảm ơn quý khách!`;

              // gửi thông báo vào hòm thư người nhận
              const inbox = await AppUserInboxModel.create({
                     type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
                     from_username: "Hệ Thống",
                     to_uid: user.id,
                     to_username: user.username,
                     title: titleInbox,
                     content: contentInbox,
              });

              return data_RegEvent;
       },



       //== LOG PLAYER BETTING ==//
       LogPlayerBetting: async (balanceFluct) => {
              // lọc bỏ các action khác
              const ALLOW_TRANSACTION_TYPE_ENUM = [
                     AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_BET,
                     AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_CANCEL_BET,
                     AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_REPEAT_BET,
                     AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_REFURN_BET
              ];
              if (!ALLOW_TRANSACTION_TYPE_ENUM.includes(balanceFluct.type)) return;

              // trigger các sự kiện
              await Promise.allSettled([
                     // sự kiện đăng ký nạp lần đầu
                     module.exports.LogPlayerBetting_FirstDeposit(balanceFluct),
                     // sự kiện mốc nạp
                     module.exports.LogPlayerBetting_MilestoneDeposit(balanceFluct)
              ]);
       },




       //== LOG PLAYER BETTING FIRST DEPOSIT ==//
       LogPlayerBetting_FirstDeposit: async (balanceFluct) => {
              // lấy sự kiện đăng ký nạp lần đầu
              const regFirstDeposit = await AppEventFirstDepositModel.findOne({ where: { uid: balanceFluct.uid } });
              if (!regFirstDeposit) return;

              // nếu sự kiện đã đạt được thì không xử lý nữa
              if (regFirstDeposit.isCanReceiveReward) return;

              // kiểm tra sự kiện đã đạt được chưa
              if (regFirstDeposit.totalBettingAmount >= regFirstDeposit.targetAmount) return;

              // kiểm tra xem người chơi đã nhận thưởng sự kiện chưa
              if (regFirstDeposit.isReceiveReward) return;

              /****
               * Vì lấy từ biến động số dư nên hành động phải đảo ngược lại
               * Ví dụ:
               * - Nếu hành động là cộng thì phải trừ vào tổng cược
               * - Nếu hành động là trừ thì phải cộng vào tổng cược
               */

              // kiểm tra kiểu biến động và cộng trừ vào tiền cược
              if (balanceFluct.action_type === AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS) {
                     // cộng vào tiền cược, nhưng không để âm
                     regFirstDeposit.totalBettingAmount -= balanceFluct.amount;
                     if (regFirstDeposit.totalBettingAmount < 0) {
                            regFirstDeposit.totalBettingAmount = 0;
                     }
              }

              if (balanceFluct.action_type === AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS) {
                     // trừ vào tiền cược
                     regFirstDeposit.totalBettingAmount += balanceFluct.amount;
              }

              // cập nhật lại các thông số đăng ký sự kiện nếu đạt được
              if (regFirstDeposit.totalBettingAmount >= regFirstDeposit.targetAmount) {
                     // set lại tổng cược bằng số tiền cần đạt
                     regFirstDeposit.totalBettingAmount = regFirstDeposit.targetAmount;
                     regFirstDeposit.isCanReceiveReward = true;
              }
              return await regFirstDeposit.save();
       },

       //== LOG PLAYER BETTING MILESTONE DEPOSIT ==//
       LogPlayerBetting_MilestoneDeposit: async (balanceFluct) => {
              // Lấy milestone deposit cho tuần hiện tại
              const startOfWeek = OS_TIME().utcOffset(7).startOf('week').toDate();
              const milestone = await AppEventMilestoneDepositModel.findOne({
                     where: {
                            uid: balanceFluct.uid,
                            weekStart: startOfWeek
                     }
              });

              if (!milestone) return;

              // Kiểm tra trạng thái sự kiện
              if (milestone.event_status !== AppEventMilestoneDepositModel.EVENT_STATUS_ENUM.ACTIVE) return;

              // Cập nhật tổng tiền cược
              if (balanceFluct.action_type === AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS) {
                     // Trừ vào tiền cược (vì đây là tiền thắng), chống âm
                     milestone.totalBettingAmount -= balanceFluct.amount;
                     if (milestone.totalBettingAmount < 0) {
                            milestone.totalBettingAmount = 0;
                     }
              }

              if (balanceFluct.action_type === AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS) {
                     // Cộng vào tiền cược (vì đây là tiền cược)
                     milestone.totalBettingAmount += balanceFluct.amount;
              }

              return await milestone.save();
       },


       //== GET REFURND BET ==//
       GetRefundBet: async (uid) => {
              // trả về tuần này hoàn trả bao nhiêu, tổng hoàn trả bao nhiêu theo từng loại game
              const now = OS_TIME();
              const startOfWeek = now.utcOffset(7).startOf("week");
              const endOfWeek = startOfWeek.utcOffset(7).add(6, "day").endOf("day");

              // Lấy dữ liệu theo từng loại game cho tuần hiện tại
              const weeklyResults = await AppUserRefundBetModel.findAll({
                  attributes: [
                      'game_type',
                      [fn("SUM", col("refund_amount")), "weeklyTotal"]
                  ],
                  where: {
                      uid,
                      status: AppUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                      refund_time: {
                          [Op.between]: [startOfWeek.toDate(), endOfWeek.toDate()],
                      },
                  },
                  group: ['game_type'],
                  raw: true,
              });

              // Lấy dữ liệu theo từng loại game cho tổng cộng
              const totalResults = await AppUserRefundBetModel.findAll({
                  attributes: [
                      'game_type',
                      [fn("SUM", col("refund_amount")), "total"]
                  ],
                  where: {
                      uid,
                      status: AppUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                  },
                  group: ['game_type'],
                  raw: true,
              });

              // Khởi tạo object với các loại game
              const weekly_refund_amount = {
                  game_system: 0,
                  game_api: 0,
                  game_lottery: 0,
                  game_sport: 0
              };

              const total_refund_amount = {
                  game_system: 0,
                  game_api: 0,
                  game_lottery: 0,
                  game_sport: 0
              };

              // Cập nhật dữ liệu tuần
              weeklyResults.forEach(result => {
                  weekly_refund_amount[result.game_type] = parseFloat(result.weeklyTotal || 0);
              });

              // Cập nhật dữ liệu tổng
              totalResults.forEach(result => {
                  total_refund_amount[result.game_type] = parseFloat(result.total || 0);
              });

              return {
                  weekly_refund_amount,
                  total_refund_amount,
              };
       },
}
