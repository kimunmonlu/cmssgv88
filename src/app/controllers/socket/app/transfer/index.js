const ActionLocker = require("@Utils/actionLocker");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
const { AppUserTransferModel } = require("@Models/app/transfer/transfer.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");

module.exports = {
       onData: async (socket, data) => {
              if (UTIL.checkMissingKey(data, "amount")) return;
              if (UTIL.checkMissingKey(data, "username")) return;
              if (UTIL.checkMissingKey(data, "otp")) return;
              if (UTIL.checkMissingKey(data, "content")) return;

              const otp = data.otp >> 0;
              const amount = data.amount >> 0;
              const content = data.content || "";
              const username = data.username || null;

              if (username == socket.nickname)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "notify",
                                   notify_data: {
                                          type: "error",
                                          message: "Không thể chuyển cho chính mình!",
                                   },
                            }),
                     );
              if (amount < 1000)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "notify",
                                   notify_data: {
                                          type: "error",
                                          message: "Số tiền tối thiểu là 1000!",
                                   },
                            }),
                     );

              const lockAction = {
                     key: `app:user:transfer:transfer_balance:${socket.UID}`,
                     time: 3000, // ms
              };

              const actionHandle = await ActionLocker.lockAndRun(
                     lockAction.key,
                     async () => {
                            const userTransfer = await AppUserModel.findOne({
                                   where: { id: socket.UID },
                            });
                            if (!userTransfer)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "notify",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Người chuyển không tồn tại!",
                                                 },
                                          }),
                                   );

                            // CHECK VERIFY PHONE TRƯỚC
                            if (userTransfer.verify == AppUserModel.VERIFY_ENUM.FALSE)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "notify",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Tài khoản chưa kích hoạt!",
                                                 },
                                          }),
                                   );

                            if (userTransfer.balance < amount)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "notify",
                                                 notify_data: {
                                                        type: "error",
                                                        message: `Số dư không đủ!`,
                                                 },
                                          }),
                                   );

                            // CHECK OTP
                            const cacheAction = {
                                   key: `app:user:security:get_otp:transfer_balance:${socket.UID}`,
                            };
                            const otpCode = await REDIS.get(cacheAction.key);

                            if (!otpCode || otpCode.code != otp)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "notify",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Mã OTP không chính xác!",
                                                 },
                                          }),
                                   );

                            const userTarget = await AppUserModel.findOne({
                                   where: { nickname: username },
                            });

                            if (!userTarget)
                                   return socket.red(
                                          SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                 notify_type: "notify",
                                                 notify_data: {
                                                        type: "error",
                                                        message: "Người chơi không tồn tại!",
                                                 },
                                          }),
                                   );

                            // CHECK USER TARGET IS VERIFY PHONE

                            let userBeforeBalance = userTransfer.balance;
                            let balance = 0;
                            let balanceTarget = 0;
                            let userTargetBeforeBalance = userTarget.balance;

                            userTarget.balance += amount;
                            await userTarget.save();
                            balanceTarget = userTarget.balance;

                            userTransfer.balance -= amount;
                            await userTransfer.save();
                            balance = userTransfer.balance;

                            REDIS.delete(cacheAction.key);

                            let titleInbox = `Nhận ${UTIL.numberWithCommas(amount)} từ ${socket.nickname}.`;
                            let contentInbox = `Bạn nhận được ${UTIL.numberWithCommas(amount)} từ người chơi ${socket.nickname}.`;
                            if (content) contentInbox += `\nNội dung: ${content}`;

                            // gửi thông báo vào hòm thư người nhận
                            AppUserInboxModel.create({
                                   type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
                                   from_username: "Hệ Thống",
                                   to_uid: userTarget.id,
                                   to_username: userTarget.username,
                                   title: titleInbox,
                                   content: contentInbox,
                            });

                            let SendertitleInbox = `Tặng ${UTIL.numberWithCommas(amount)} tới ${userTarget.nickname}.`;
                            let SendercontentInbox = `Hệ thống vừa nhận thấy bạn đã tặng ${UTIL.numberWithCommas(amount)} tới người chơi ${userTarget.nickname}.`;
                            if (content) SendercontentInbox += `\nNội dung: ${content}\n`;
                            SendercontentInbox += `Thời gian: ${OS_TIME().format("DD/MM/YYYY HH:mm:ss")}`;

                            // gửi thông báo vào hòm thư người nhận
                            AppUserInboxModel.create({
                                   type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
                                   from_username: "Hệ Thống",
                                   to_uid: socket.UID,
                                   to_username: socket.username,
                                   title: SendertitleInbox,
                                   content: SendercontentInbox,
                            });

                            await AppUserBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   userTransfer.id,
                                   userTransfer.username,
                                   AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                   AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.TRANSFER_BALANCE_TO_PLAYER,
                                   null,
                                   null,
                                   null,
                                   null,
                                   Number(amount),
                                   userBeforeBalance,
                                   balance,
                                   `Chuyển quà tặng ${UTIL.numberWithCommas(amount)} tới ${userTarget.username}.`,
                            );

                            await AppUserBalanceFluctModel.createBalaceFluct(
                                   null,
                                   null,
                                   userTarget.id,
                                   userTarget.username,
                                   AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                   AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.RECIVER_BALANCE_FROM_PLAYER,
                                   null,
                                   null,
                                   null,
                                   null,
                                   Number(amount),
                                   userTargetBeforeBalance,
                                   balanceTarget,
                                   `Nhận tiền quà tặng ${UTIL.numberWithCommas(amount)} chuyển từ ${userTransfer.username}.`,
                            );

                            const logUserTransfer = AppUserTransferModel.create({
                                   uid: socket.UID,
                                   username: socket.username,
                                   nickname: socket.nickname,
                                   receiver_uid: userTarget.id,
                                   receiver_username: userTarget.username,
                                   receiver_nickname: userTarget.nickname,
                                   amount: amount,
                                   user_before_balance: userBeforeBalance,
                                   user_after_balance: balance,
                                   receiver_before_balance: userTargetBeforeBalance,
                                   receiver_after_balance: balanceTarget,
                                   content: content,
                                   status: AppUserTransferModel.STATUS_ENUM.SUCCESS,
                                   note: `${socket.username} chuyển ${UTIL.numberWithCommas(amount)} tới ${userTarget.username}.`,
                            });

                            // gửi thông báo tới người nhận
                            MAIN_SOCKET.UTIL.emitTo(
                                   userTarget.id,
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "success",
                                                 message: `Bạn nhận được ${UTIL.numberWithCommas(amount)} từ ${socket.nickname}.`,
                                          },
                                   }),
                                   MAIN_SOCKET.users,
                            );

                            // cập nhật số dư cho người nhận
                            MAIN_SOCKET.UTIL.emitTo(
                                   userTarget.id,
                                   SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                          user: { balance: balanceTarget },
                                   }),
                                   MAIN_SOCKET.users,
                            );
                            // gửi thông báo có mail mới
                            MAIN_SOCKET.UTIL.emitTo(
                                   userTarget.id,
                                   SOCKET_RESP_DATA(SOCKET_EVENT.INBOX, {
                                          new_inbox: 1,
                                   }),
                                   MAIN_SOCKET.users,
                            );

                            socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "notify",
                                          notify_data: {
                                                 type: "success",
                                                 message: `Đã chuyển ${UTIL.abbreviateNumber(amount)} tới ${userTarget.nickname}.`,
                                          },
                                   }),
                            );
                            socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.INBOX, {
                                          new_inbox: 1,
                                   }),
                            );
                            // cập nhật số dư cho người chuyển
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                          user: { balance },
                                   }),
                            );
                     },
                     lockAction.time,
                     false,
              ); // Lock 300ms

              if (!actionHandle)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "notify",
                                   notify_data: {
                                          type: "error",
                                          message: "Bạn thao tác quá nhanh!",
                                   },
                            }),
                     );
       },
};
