const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const UTIL = require("@Utils/helper");
const EventService = require("@Services/event/event.service");
const crypto = require('crypto');

module.exports = {
    webhook: async function (req, res) {
        try {
            console.log("PAYOS WEBHOOK RECEIVED:", req.body);
            
            const { 
                code,
                desc,
                success,
                data,
                signature 
            } = req.body;

            // Kiểm tra success flag
            if (!success) {
                console.log("Payment failed:", desc);
                return res.status(200).json({ success: false, message: desc });
            }

            // Kiểm tra code = "00" (thành công)
            if (code !== "00") {
                console.log("Payment failed with code:", code, desc);
                return res.status(200).json({ success: false, message: desc });
            }

            // Extract data từ nested object
            const {
                orderCode,
                amount,
                description,
                accountNumber,
                reference,
                transactionDateTime,
                currency,
                paymentLinkId
            } = data || {};

            // Verify signature theo PayOS documentation
            const config = require("@Configs/lib/payment/okepay/config");
            const expectedSignature = crypto
                .createHmac('sha256', config.scretkey)
                .update(JSON.stringify(req.body))
                .digest('hex');

            if (signature !== expectedSignature) {
                console.log("Invalid signature:", { received: signature, expected: expectedSignature });
                return res.status(400).json({ success: false, message: "Invalid signature" });
            }

            // Tìm giao dịch theo orderCode
            const paymentTransaction = await AppPaymentTransactionModel.findOne({
                where: { 
                    transaction_id: orderCode,
                    status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING
                }
            });

            if (!paymentTransaction) {
                console.log(`Transaction not found for orderCode: ${orderCode}`);
                return res.status(200).json({ success: false, message: "Transaction not found" });
            }

            const user = await AppUserModel.findOne({
                where: { id: paymentTransaction.uid }
            });

            if (!user) {
                console.log(`User not found for uid: ${paymentTransaction.uid}`);
                return res.status(200).json({ success: false, message: "User not found" });
            }

            // Cập nhật thông tin giao dịch với số tiền thực tế từ webhook
            const actualAmount = Number(amount);
            const feeAmount = Number(paymentTransaction.feePercent) > 0 ? (actualAmount * Number(paymentTransaction.feePercent)) / 100 : 0;
            const receivedAmount = actualAmount - feeAmount;

            console.log(`* PAYOS WEBHOOK UPDATE - OrderCode: ${orderCode}`);
            console.log(`* Actual Amount: ${actualAmount}, Fee: ${feeAmount}, Received: ${receivedAmount}`);

            paymentTransaction.actAmount = actualAmount;
            paymentTransaction.feeAmount = feeAmount;
            paymentTransaction.recAmount = receivedAmount;
            paymentTransaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS;
            paymentTransaction.transaction_callback = JSON.stringify({
                code,
                desc,
                success,
                data,
                signature
            });

            const beforeBalance = user.balance;
            await paymentTransaction.save();
            
            user.balance += receivedAmount;
            await user.save();
            const afterBalance = user.balance;

            // Tạo lịch sử biến động số dư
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
                receivedAmount,
                beforeBalance,
                afterBalance,
                `Nạp tiền PayOS thành công ${UTIL.numberWithCommas(actualAmount)}, phí ${UTIL.numberWithCommas(feeAmount)}. Mã giao dịch: ${paymentTransaction.transaction_id}`,
            );

            // Gọi event hook để xử lý các sự kiện liên quan tới nạp tiền
            EventService.EventPaymentHook(user, paymentTransaction);

            // Gửi thông báo socket cho user và admin
            if (typeof MAIN_SOCKET !== 'undefined' && MAIN_SOCKET.UTIL) {
                // Thông báo cho user
                MAIN_SOCKET.UTIL.emitTo(
                    user.id,
                    SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                        notify_type: "common",
                        notify_data: {
                            type: "success",
                            message: `Bạn vừa nạp thành công ${UTIL.numberWithCommas(receivedAmount)}!`,
                        },
                    }),
                    MAIN_SOCKET.users,
                );

                // Cập nhật balance cho user
                MAIN_SOCKET.UTIL.emitTo(
                    user.id,
                    SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                        user: { balance: user.balance },
                    }),
                    MAIN_SOCKET.users,
                );

                // Thông báo cho admin
                MAIN_SOCKET.UTIL.broadcast(
                    MAIN_SOCKET.admins,
                    SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                        notify_type: "payment",
                        notify_data: {
                            type: "deposit",
                            user: user,
                            amount: receivedAmount,
                            transaction_id: paymentTransaction.transaction_id,
                        },
                    }),
                );
            }

            console.log(`PayOS payment completed successfully for orderCode: ${orderCode}, amount: ${actualAmount}`);
            
            return res.status(200).json({ success: true, message: "Payment processed successfully" });

        } catch (error) {
            console.error("PayOS webhook error:", error);
            return res.status(500).json({ success: false, message: "Internal server error" });
        }
    }
};
