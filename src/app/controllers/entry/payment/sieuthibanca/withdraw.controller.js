const { AppPaymentConfigModel } = require("@Models/app/payment/payment_config.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = {
       BankAndMomo: async function (req, res) {
              try {
                     const { request_id, signature, status, msg } = req.query;

                     const transaction = await AppPaymentTransactionModel.findOne({
                            where: {
                                   transaction_id: request_id,
                                   // status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING
                            },
                     });

                     if (!transaction) return res.status(200).json(RESP_DATA.ERROR(404, "Transaction not found!"));

                     if (status === "2") {
                            transaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS;
                     } else {
                            transaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.FAILED;
                     }

                     transaction.transaction_callback = JSON.stringify(req.query);
                     transaction.transaction_info =
                            "Đã hoàn tất giao dịch lúc: " + OS_TIME().format("YYYY-MM-DD HH:mm:ss");

                     await transaction.save();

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

                     await transaction.save();
                     user.balance += Number(transaction.recAmount);
                     await user.save();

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
                                          type: "withdraw",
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
};
