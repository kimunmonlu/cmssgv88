const workerpool = require('workerpool');

const { AppUserModel } = require("@Models/app/user/user.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const { AppUserTipModel } = require("@Models/app/tip/tip.model");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");
const { AppUserTelegramModel } = require("@Models/app/telegram/telegram.model");
const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");
// const { CmsLogBalanceImpactModel } = require("@Models/cms/logs/balance_impact.model");

const RoleService = require("@Services/http/app/role.service");
const UtilString = require("@Utils/string/random");
const PaymentTransactionService = require("@Services/payment/payment_transaction.service");
const GameState = require("@Controllers/socket/app/action/GameState");
const UserUpdateLogService = require("@Services/http/app/user_update_log.service");
const { AppUserUpdateLogModel } = require("@Models/app/user_update_log/user_update_log.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { Op } = require('sequelize');
const sequelize = require("@Databases/mysql");

module.exports = {
       GetUserInfo: async function (id) {
              let assocScopes = [];
              const info = await AppUserModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["password", "role", "deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              return RESP_DATA.SUCCESS(info);
       },
       GetListUsers: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              time_range = {},
              game_type = "all",
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppUserModel.count({ where: match, distinct }), // Count query
                     AppUserModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [
                                   ["is_online", sort],
                                   ["id", sort],
                            ],
                            attributes,
                            distinct,
                     }),
              ]);

              const data_success = await Promise.all(
                     data.map(async (item) => {
                            const plainItem = item.get({ plain: true }); // chuyển từ Sequelize instance thành object thường
                            const statis = await PaymentTransactionService.GetSatisPaymentUser(plainItem.id);

                            const refund = { valid_bet: 0, win_lose: 0 };

                            const refundBet = await AppUserRefundBetModel.findAll({
                                   where: {
                                          uid: plainItem.id,
                                          status: AppUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS,
                                          createdAt: time_range.createdAt,
                                          // Nếu game_type khác "all" thì thêm điều kiện game_type vào where
                                          ...(game_type !== "all" ? { game_type: game_type } : {}),
                                   },
                                   attributes: ["refund_type", "refund_amount"],
                            });

                            refundBet.forEach(item => { refund[item.refund_type] += item.refund_amount; });

                            return {
                                   ...plainItem,
                                   ...statis,
                                   ...{ refund_bet: refund },
                            };
                     }),
              );

              const [start, end] = UTIL.squelizeExtractDateRange(time_range.createdAt);

              const workerCaclWinloseGame = workerpool.pool('./src/app/workers/app/user/cacl_total_winlose_game.js', {
                     maxWorkers: 1, // chỉ cần 1 worker
                     workerType: 'thread'
              });

              const userIds = data_success.map(item => item.id);
              const results = await workerCaclWinloseGame.exec('calculate', [userIds, start, end, game_type]);

              // Thêm cột profit vào từng user trong data_success dựa vào kết quả trả về từ results
              const data_success_with_profit = data_success.map(user => {
                     const found = results.find(r => r.uid === user.id);
                     return {
                            ...user,
                            profit: found
                                   ? { total_win: found.total_win, total_lose: found.total_lose, total_fee: found.total_fee, total_bet: found.total_bet }
                                   : { total_win: 0, total_lose: 0, total_fee: 0, total_bet: 0 }
                     };
              });

              try {
                     // 🔴 ĐÓNG WORKER SAU KHI XỬ LÝ XONG
                     await workerCaclWinloseGame.terminate();
              } catch (e) {
                     console.log(e);
              }


              return RESP_DATA.SUCCESS({
                     result: data_success_with_profit,
                     page,
                     limit,
                     total,
              });
       },
       GetListDealers: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppUserModel.count({ where: match, distinct }), // Count query
                     AppUserModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       UpdateUserAvatar: async function (id, file) {
              let assocScopes = [];
              const info = await AppUserModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["password", "role", "deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );

              const imageType = file.mimetype.replace(file.mimetype.split("/")[0] + "/", ".");
              require("fs").renameSync(file.tempFilePath, file.tempFilePath + imageType);
              file.tempFilePath = file.tempFilePath + imageType;

              const storage = require("@Libs/storage/index");

              const upload = await storage.upload(file.tempFilePath, "images");

              if (!upload)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_STORAGE.UPLOAD_ERROR,
                            TEXT_ENUM.ERROR_STORAGE.UPLOAD_ERROR,
                            { error: "upload_failed" },
                     );

              if (upload?.status && upload?.data && upload.status) {
                     info.avatar = upload.data.file_url;
                     await info.save();
                     info.reload();
                     return RESP_DATA.SUCCESS({
                            user: info,
                            upload: upload.data,
                     });
              } else {
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_STORAGE.UPLOAD_ERROR,
                            TEXT_ENUM.ERROR_STORAGE.UPLOAD_ERROR,
                            upload,
                     );
              }
       },
       UpdateUserInfo: async function (data, adminInfo = null) {
              let assocScopes = [];
              const info = await AppUserModel.scope(assocScopes).findOne({
                     where: { id: data.id },
                     attributes: { exclude: ["deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              const oldData = {
                     phone: info.phone,
              };

              if (data?.account_type && Object.values(AppUserModel.ACCOUNT_TYPE_ENUM).indexOf(data.account_type) > -1)
                     info.account_type = data.account_type;
              if (data?.name) info.name = data.name;
              if (data?.username) {
                     if (info.username != data.username) {
                            const CheckDumplicate = await AppUserModel.findByUsername(data.username);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.UsernameExists,
                                   );
                            info.username = data.username;
                     }
              }
              if (data?.phone) {
                     if (info.phone != data.phone) {
                            const CheckDumplicate = await AppUserModel.findByPhoneNumber(data.phone);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.PhoneExists,
                                   );
                            info.phone = data.phone;
                     }
              }
              if (data?.email) {
                     if (info.email != data.email) {
                            const CheckDumplicate = await AppUserModel.findByEmail(data.email);
                            if (!!CheckDumplicate)
                                   return RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                                          TEXT_ENUM.ERROR_AUTH_MESSAGE.EmailExists,
                                   );
                            info.email = data.email;
                     }
              }
              if (data?.status && Object.values(AppUserModel.STATUS_ENUM).indexOf(data.status) > -1)
                     info.status = data.status;
              if (Object.keys(data).includes("role")) {
                     const role = await RoleService.getRoleInfo(data.role);
                     if (role) info.role = role.id;
              }

              if (
                     Object.keys(data).includes("verify") &&
                     Object.values(AppUserModel.VERIFY_ENUM).indexOf(data.verify) > -1
              ) {
                     if (data.verify == AppUserModel.VERIFY_ENUM.FALSE) {
                            info.verify = data.verify;
                            // gỡ liên kết tele
                            const telegram = await AppUserTelegramModel.findOne({
                                   where: { uid: info.id },
                            });
                            if (telegram) await telegram.destroy({ force: true });
                            info.phone = null;
                            info.telegram_id = null;
                     }
                     info.verify = data.verify;
              }

              if (data?.referral_code) {
                     const referral = await AgentUserModel.findOne({
                            where: { referral_code: data.referral_code },
                     });
                     if (!referral) return RESP_DATA.ERROR(404, "Không tìm thấy đại lý này!");
                     info.referral_uid = referral.id;
              }

              if (typeof data.is_block_chat === "boolean") {
                     info.is_block_chat = data.is_block_chat;
              }
              await info.save();
              await info.reload();
              try {
                     if (adminInfo) {
                            await UserUpdateLogService.logChangesFromObjects({
                                   uid: info.id,
                                   oldData: oldData,
                                   newData: {
                                          email: info.email,
                                          phone: info.phone,
                                   },
                                   updated_by: adminInfo.userId,
                                   updated_by_type: AppUserUpdateLogModel.UPDATED_BY_TYPE_ENUM.CMS,
                                   ip: adminInfo.ip,
                                   user_agent: adminInfo.userAgent,
                                   note: adminInfo.note || `CMS admin updated user #${info.id}`,
                            });
                     }
              } catch (logError) {
                     console.error("[UpdateUserInfo] Failed to log user update:", logError);
              }

              // nếu blocked và user đang online thì kick authen
              if (data.status == AppUserModel.STATUS_ENUM.BLOCKED) {
                     Object.values(MAIN_SOCKET.users).forEach((member) => {
                            // phát hiện đang có người online cùng acc này
                            if (member.UID == info.id) {
                                   console.log(
                                          `[DEBUG] KICK USER ${member.UID}:${member.username} because blocked by admin!`,
                                   );
                                   member.close();

                                   // xóa khỏi danh sách online
                                   MAIN_SOCKET.UTIL.removeFromListOnline(member, MAIN_SOCKET.users);

                                   if (member.GAME_CODE !== null && member.ROOM_CODE !== null) {
                                          const GAME = GAMES[member.GAME_CODE];
                                          const ROOM = GAME.ROOMS[member.ROOM_CODE];

                                          if (ROOM.players[String(member.UID)] === member) {
                                                 delete ROOM.players[String(member.UID)];
                                          }
                                   }

                                   GameState.leaveGame(member);
                                   member.auth = false;
                                   if (member) delete member;

                                   clearInterval(member.pingInterval); // Dừng gửi ping khi client ngắt kết nối
                                   clearInterval(member.pongTimeout); // Dừng kiểm tra timeout
                            }
                     });
              }

              return RESP_DATA.SUCCESS(info);
       },
       UpdateUserPassword: async function (data) {
              const info = await AppUserModel.findOne({
                     where: { id: data.id },
                     attributes: { include: ["password"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              info.password = data.password;
              await info.save();
              info.reload();
              return RESP_DATA.SUCCESS(info);
       },
       UpdateUserBalance: async function (admin, data) {
              const TYPE_ENUM = ["plus", "minus"];
              const { id, balance, type, isMakeTransaction } = data;

              if (!Object.values(TYPE_ENUM).includes(type)) return RESP_DATA.ERROR(500, "Type is invalid!");

              if (balance <= 0) return RESP_DATA.ERROR(500, "Số tiền không hợp lệ!");

              const info = await AppUserModel.findOne({
                     where: { id },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );

              let userBeforeBalance = info.balance;

              if (type == "plus") {
                     info.balance += balance;
              } else {
                     if (info.balance < balance) return RESP_DATA.ERROR(500, "Số dư không đủ!");
                     info.balance -= balance;
              }
              let userAfterBalance = info.balance;
              let transaction_id = null;

              if (isMakeTransaction) {
                     transaction_id = await PaymentTransactionService.createUniqueTransId();

                     const paymentTransaction = await AppPaymentTransactionModel.create({
                            uid: id,
                            username: info.username,
                            gate_name: AppPaymentTransactionModel.GATE_NAME_ENUM.BANK,
                            gate_type: AppPaymentTransactionModel.GATE_TYPE_ENUM.MANUAL,
                            transaction_id,
                            transaction_type: AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                            regAmount: balance, // số tiền đăng ký
                            actAmount: balance, // số tiền thực tế - tạm = 0 chờ xử lý
                            recAmount: balance, // số tiền nhận được = 0 chờ xử lý
                            feePercent: 0, // phí
                            feeAmount: 0, // phí
                            status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS,
                            transaction_info: JSON.stringify({}),
                            transaction_data: {
                                   ...{},
                            },
                            bank_code: "Admin cộng tiền",
                            bank_account_number: "Admin cộng tiền",
                            bank_account_name: "Admin cộng tiền",
                     });
              }

              await info.save();
              info.reload();

              const transactionActionType =
                     type == "plus"
                            ? AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS
                            : AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS;
              const transactionType =
                     type == "plus"
                            ? AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.ADMIN_ADD_BALANCE
                            : AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.ADMIN_SUB_BALANCE;

              await AppUserBalanceFluctModel.createBalaceFluct(
                     admin.id,
                     admin.username,
                     info.id,
                     info.username,
                     transactionActionType,
                     transactionType,
                     null,
                     null,
                     null,
                     null,
                     Number(balance),
                     userBeforeBalance,
                     userAfterBalance,
                     `Cập nhật số dư bởi admin ${admin.username}. ${transaction_id ? `Tạo đơn nạp (Mã giao dịch: ${transaction_id})` : ""}`,
              );

              let titleInbox = "";
              let contentInbox = "";
              if (type == "plus") {
                     titleInbox = `<b><color=#FF8F00>Nhận ${UTIL.numberWithCommas(balance)} từ admin: ${admin.username}.</color></b>`;
                     contentInbox = `Bạn nhận được ${UTIL.numberWithCommas(balance)} từ admin: ${admin.username}.`;
              } else {
                     titleInbox = `<b><color=#FF8F00>Trừ ${UTIL.numberWithCommas(balance)} từ admin: ${admin.username}.</color></b>`;
                     contentInbox = `Số dư tài khoản của bạn giảm ${UTIL.numberWithCommas(balance)} từ admin: ${admin.username}.`;
              }
              contentInbox += `\nThời gian: ${OS_TIME().format("DD/MM/YYYY HH:mm:ss")}`;
              contentInbox += `\nChúc bạn chơi game vui vẻ!`;

              // gửi thông báo vào hòm thư người nhận
              AppUserInboxModel.create({
                     type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
                     from_username: "Hệ thống",
                     to_uid: info.id,
                     to_username: info.username,
                     title: titleInbox,
                     content: contentInbox,
              });

              MAIN_SOCKET.UTIL.emitTo(
                     info.id,
                     SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                            user: {
                                   balance: info.balance,
                            },
                     }),
                     MAIN_SOCKET.users,
              );

              let titleNotify = "";
              if (type == "plus") {
                     // gửi thông báo tới người nhận
                     titleNotify = `Bạn nhận được ${UTIL.numberWithCommas(balance)} từ admin: ${admin.username}.`;
              } else {
                     // gửi thông báo tới admin
                     titleNotify = `Số dư giảm ${UTIL.numberWithCommas(balance)} từ admin: ${admin.username}.`;
              }

              // gửi thông báo tới người nhận
              MAIN_SOCKET.UTIL.emitTo(
                     info.id,
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "success",
                                   message: titleNotify,
                            },
                     }),
                     MAIN_SOCKET.users,
              );
              // gửi thông báo có mail mới
              MAIN_SOCKET.UTIL.emitTo(
                     info.id,
                     SOCKET_RESP_DATA(SOCKET_EVENT.INBOX, {
                            new_inbox: 1,
                     }),
                     MAIN_SOCKET.users,
              );

              return RESP_DATA.SUCCESS(info, "Cập nhật thành công!");
       },
       KickAuthen: async function (id) {
              let assocScopes = [];
              const info = await AppUserModel.scope(assocScopes).findOne({
                     where: { id },
                     attributes: { exclude: ["password", "deletedAt"] },
              });
              if (!info)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AccountNotFound,
                            TEXT_ENUM.ERROR_CODES.AccountNotFound,
                     );
              info.security_token = UtilString.randomString(15);
              await info.save();
              info.reload();
              return RESP_DATA.SUCCESS(info);
       },
       GetUserTipHistory: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppUserTipModel.count({ where: match, distinct }), // Count query
                     AppUserTipModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       GetListBalanceFluct: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppUserBalanceFluctModel.count({ where: match, distinct }), // Count query
                     AppUserBalanceFluctModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
};
