const { AppPaymentConfigModel } = require("@Models/app/payment/payment_config.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const PaymentTransactionService = require("@Services/payment/payment_transaction.service");
const { AppUserModel } = require("@Models/app/user/user.model");
const EventService = require("@Services/event/event.service");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");

module.exports = {
       Bank: async function (req, res) {
              try {
                     const { bank_trans_id, message, amount, account, uid, signature, status, msg } = req.query;

                     const transaction = await AppPaymentTransactionModel.findOne({
                            where: {
                                   transaction_id: uid,
                                   status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING,
                            },
                     });

                     if (!transaction) return res.status(200).json(RESP_DATA.ERROR(404, "Transaction not found!"));
                     const user = await AppUserModel.findOne({
                            where: { id: transaction.uid },
                     });
                     if (!user) return res.status(200).json(RESP_DATA.ERROR(404, "User not found!"));

                     // Check if this is user's first successful deposit
                     const hasFirstDeposit = await AppPaymentTransactionModel.findOne({
                            where: {
                                   uid: user.id,
                                   transaction_type: AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS,
                                   is_first: AppPaymentTransactionModel.IS_FIRST.TRUE,
                            },
                     });

                     if (!hasFirstDeposit) transaction.is_first = true;

                     transaction.actAmount = Number(amount);
                     transaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS;
                     const realActFee = (Number(transaction.actAmount) * Number(transaction.feePercent)) / 100;
                     transaction.feeAmount = realActFee;
                     transaction.recAmount = Number(transaction.actAmount) - Number(transaction.feeAmount);
                     transaction.transaction_callback = JSON.stringify({
                            bank_trans_id,
                            message,
                            amount,
                            account,
                            uid,
                            signature,
                            status,
                            msg,
                     });

                     const beforeBalance = user.balance;
                     await transaction.save();
                     user.balance += Number(transaction.recAmount);
                     await user.save();
                     const afterBalance = user.balance;

                     await AppUserBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            user.id,
                            user.username,
                            AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                            AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.PAYMENT_DEPOSIT,
                            null,
                            null,
                            null,
                            null,
                            Number(transaction.recAmount),
                            beforeBalance,
                            afterBalance,
                            `Nạp tiền bank auto ${UTIL.numberWithCommas(transaction.actAmount)}, phí ${transaction.feeAmount}. Mã giao dịch: ${transaction.transaction_id}`,
                     );

                     // gọi event hook để xử lý các sự kiện liên quan tới nạp tiền
                     EventService.EventPaymentHook(user, transaction);

                     // set notify to new contractor
                     MAIN_SOCKET.UTIL.emitTo(
                            transaction.uid,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: `Bạn vừa nạp thành công ${UTIL.numberWithCommas(transaction.recAmount)}!`,
                                   },
                            }),
                            MAIN_SOCKET.users,
                     );
                     MAIN_SOCKET.UTIL.emitTo(
                            transaction.uid,
                            SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                   user: { balance: user.balance },
                            }),
                            MAIN_SOCKET.users,
                     );

                     MAIN_SOCKET.UTIL.broadcast(
                            MAIN_SOCKET.admins,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "payment",
                                   notify_data: {
                                          type: "deposit",
                                          user: user,
                                          amount: transaction.recAmount,
                                          transaction_id: transaction.transaction_id,
                                   },
                            }),
                     );

                     return res.status(200).json(RESP_DATA.SUCCESS("Success!"));
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              }
       },
       Momo: async function (req, res) {
              try {
                     const { momo_trans_id, message, amount, account, uid, signature, status, msg } = req.query;

                     const transaction = await AppPaymentTransactionModel.findOne({
                            where: {
                                   transaction_id: uid,
                                   status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING,
                            },
                     });

                     if (!transaction) return res.status(200).json(RESP_DATA.ERROR(404, "Transaction not found!"));
                     const user = await AppUserModel.findOne({
                            where: { id: transaction.uid },
                     });
                     if (!user) return res.status(200).json(RESP_DATA.ERROR(404, "User not found!"));

                     // Check if this is user's first successful deposit
                     const hasFirstDeposit = await AppPaymentTransactionModel.findOne({
                            where: {
                                   uid: user.id,
                                   transaction_type: AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS,
                                   is_first: AppPaymentTransactionModel.IS_FIRST.TRUE,
                            },
                     });

                     if (!hasFirstDeposit) transaction.is_first = true;

                     transaction.actAmount = Number(amount);
                     transaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS;
                     const realActFee = (Number(transaction.actAmount) * Number(transaction.feePercent)) / 100;
                     transaction.feeAmount = realActFee;
                     transaction.recAmount = Number(transaction.actAmount) - Number(transaction.feeAmount);
                     transaction.transaction_callback = JSON.stringify({
                            momo_trans_id,
                            message,
                            amount,
                            account,
                            uid,
                            signature,
                            status,
                            msg,
                     });

                     const beforeBalance = user.balance;
                     await transaction.save();
                     user.balance += Number(transaction.recAmount);
                     await user.save();
                     const afterBalance = user.balance;

                     await AppUserBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            user.id,
                            user.username,
                            AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                            AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.PAYMENT_DEPOSIT,
                            null,
                            null,
                            null,
                            null,
                            Number(transaction.recAmount),
                            beforeBalance,
                            afterBalance,
                            `Nạp tiền momo auto ${UTIL.numberWithCommas(transaction.actAmount)}, phí ${transaction.feeAmount}. Mã giao dịch: ${transaction.transaction_id}`,
                     );

                     // gọi event hook để xử lý các sự kiện liên quan tới nạp tiền
                     EventService.EventPaymentHook(user, transaction);

                     // set notify to new contractor
                     MAIN_SOCKET.UTIL.emitTo(
                            transaction.uid,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: `Bạn vừa nạp thành công ${UTIL.numberWithCommas(transaction.recAmount)}!`,
                                   },
                            }),
                            MAIN_SOCKET.users,
                     );

                     MAIN_SOCKET.UTIL.broadcast(
                            MAIN_SOCKET.admins,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "payment",
                                   notify_data: {
                                          type: "deposit",
                                          user: user,
                                          amount,
                                          transaction_id,
                                   },
                            }),
                     );

                     MAIN_SOCKET.UTIL.emitTo(
                            transaction.uid,
                            SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                   user: { balance: user.balance },
                            }),
                            MAIN_SOCKET.users,
                     );

                     return res.status(200).json(RESP_DATA.SUCCESS("Success!"));
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              }
       },
       Usdt: async function (req, res) {
              try {
                     const { usdt_trans_id, message, amount, uid, signature, status, msg } = req.query;

                     const transaction = await AppPaymentTransactionModel.findOne({
                            where: {
                                   transaction_id: uid,
                                   status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING,
                            },
                     });

                     if (!transaction) return res.status(200).json(RESP_DATA.ERROR(404, "Transaction not found!"));
                     const user = await AppUserModel.findOne({
                            where: { id: transaction.uid },
                     });
                     if (!user) return res.status(200).json(RESP_DATA.ERROR(404, "User not found!"));

                     const config = await AppPaymentConfigModel.findOne({
                            where: {
                                   gate_name: AppPaymentTransactionModel.GATE_NAME_ENUM.USDT,
                                   gate_type: AppPaymentTransactionModel.GATE_TYPE_ENUM.AUTO,
                                   status: AppPaymentConfigModel.STATUS_ENUM.ACTIVE,
                            },
                     });
                     if (!config) return res.status(200).json(RESP_DATA.ERROR(404, "Config not found!"));

                     const { fee, exchange_rate } = config.config;


                     // Check if this is user's first successful deposit
                     const hasFirstDeposit = await AppPaymentTransactionModel.findOne({
                            where: {
                                   uid: user.id,
                                   transaction_type: AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS,
                                   is_first: AppPaymentTransactionModel.IS_FIRST.TRUE,
                            },
                     });

                     if (!hasFirstDeposit) transaction.is_first = true;


                     transaction.regAmount = Number(amount) * Number(exchange_rate);
                     transaction.actAmount = Number(amount) * Number(exchange_rate);
                     const realActFee = (Number(transaction.actAmount) * Number(fee)) / 100;
                     transaction.feeAmount = realActFee;
                     transaction.recAmount = Number(transaction.actAmount) - Number(transaction.feeAmount);
                     transaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS;
                     transaction.transaction_callback = JSON.stringify({
                            usdt_trans_id,
                            message,
                            amount,
                            uid,
                            signature,
                            status,
                            msg,
                     });

                     const beforeBalance = user.balance;
                     await transaction.save();
                     user.balance += Number(transaction.recAmount);
                     await user.save();
                     const afterBalance = user.balance;

                     await AppUserBalanceFluctModel.createBalaceFluct(
                            null,
                            null,
                            user.id,
                            user.username,
                            AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                            AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.PAYMENT_DEPOSIT,
                            null,
                            null,
                            null,
                            null,
                            Number(transaction.recAmount),
                            beforeBalance,
                            afterBalance,
                            `Nạp tiền usdt auto ${UTIL.numberWithCommas(transaction.actAmount)}, phí ${transaction.feeAmount}. Mã giao dịch: ${transaction.transaction_id}`,
                     );

                     // gọi event hook để xử lý các sự kiện liên quan tới nạp tiền
                     EventService.EventPaymentHook(user, transaction);

                     // set notify to new contractor
                     MAIN_SOCKET.UTIL.emitTo(
                            transaction.uid,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: `Bạn vừa nạp thành công ${UTIL.numberWithCommas(transaction.recAmount)}!`,
                                   },
                            }),
                            MAIN_SOCKET.users,
                     );
                     MAIN_SOCKET.UTIL.emitTo(
                            transaction.uid,
                            SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                   user: { balance: user.balance },
                            }),
                            MAIN_SOCKET.users,
                     );

                     return res.status(200).json(RESP_DATA.SUCCESS("Success!"));
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              }
       },
};
