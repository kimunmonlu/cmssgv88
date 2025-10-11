/****
 * Check payment order status
 */

const { getOrderStatus } = require("@Libs/payment/okepay");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const UTIL = require("@Utils/helper");
const EventService = require("@Services/event/event.service");

// Khai báo global PAYMENT_TASK nếu chưa có
if (!global.PAYMENT_TASK) {
  global.PAYMENT_TASK = {};
}
if (!global.PAYMENT_TASK.DEPOSIT) {
  global.PAYMENT_TASK.DEPOSIT = {};
}

module.exports = {
  DEPOSIT: {
    createTask: async (transId, orderCode) => {
      // Kiểm tra nếu task đã tồn tại thì dừng trước
      if (PAYMENT_TASK.DEPOSIT[transId] && PAYMENT_TASK.DEPOSIT[transId].stopTask) {
        PAYMENT_TASK.DEPOSIT[transId].stopTask();
      }

      // Tạo task mới
      const task = setInterval(async () => {
        try {
          // Kiểm tra trạng thái order
          const orderStatus = await getOrderStatus(orderCode);

          console.log("* CHECK ORDER STATUS: ", orderStatus);
          console.log("* ORDER STATUS DATA: ", JSON.stringify(orderStatus?.data, null, 2));

          // Nếu order thành công thì dừng task
          if (orderStatus && orderStatus.status === true) {

            if (orderStatus?.data?.orderCode && orderStatus?.data?.status === "PAID") {

              // nếu order thành công thì cập nhật trạng thái của bank history
              const paymentTransaction = await AppPaymentTransactionModel.findOne({
                where: { transaction_id: orderStatus.data.orderCode }
              });

              if (paymentTransaction) {
                // Cập nhật số tiền thực tế từ API response
                // PayOS trả về amount trong response, đây là số tiền thực tế đã thanh toán
                const actualAmount = Number(orderStatus.data.amount || orderStatus.data.amountRemaining || paymentTransaction.regAmount);
                const feeAmount = Number(paymentTransaction.feePercent) > 0 ? (actualAmount * Number(paymentTransaction.feePercent)) / 100 : 0;
                const receivedAmount = actualAmount - feeAmount;

                console.log(`* PAYMENT UPDATE - OrderCode: ${orderCode}`);
                console.log(`* Order Status Data:`, JSON.stringify(orderStatus.data, null, 2));
                console.log(`* Actual Amount: ${actualAmount}, Fee: ${feeAmount}, Received: ${receivedAmount}`);
                console.log(`* Fee Percent: ${paymentTransaction.feePercent}`);
                console.log(`* Reg Amount: ${paymentTransaction.regAmount}`);

                paymentTransaction.actAmount = actualAmount;
                paymentTransaction.feeAmount = feeAmount;
                paymentTransaction.recAmount = receivedAmount;
                paymentTransaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS;
                await paymentTransaction.save();

                // nếu order thành công thì cập nhật trạng thái của user
                const user = await AppUserModel.findOne({
                  where: { id: paymentTransaction.uid }
                });

                if (user) {
                  const beforeBalance = user.balance;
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
                    `Nạp tiền thành công ${UTIL.numberWithCommas(actualAmount)}, phí ${UTIL.numberWithCommas(feeAmount)}. Mã giao dịch: ${paymentTransaction.transaction_id}`,
                  );

                  await user.reload();
                }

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

                console.log(`Order ${orderCode} completed successfully. Stopping task for transId: ${transId}`);
                console.log(orderStatus.data);

                if (PAYMENT_TASK.DEPOSIT[transId] && PAYMENT_TASK.DEPOSIT[transId].stopTask) {
                  PAYMENT_TASK.DEPOSIT[transId].stopTask();
                }
                return;

              } else {
                console.log(`Order ${orderCode} failed by bank history not found. Stopping task for transId: ${transId}`);
                if (PAYMENT_TASK.DEPOSIT[transId] && PAYMENT_TASK.DEPOSIT[transId].stopTask) {
                  PAYMENT_TASK.DEPOSIT[transId].stopTask();
                }
                return;
              }

            } else if (orderStatus?.data?.orderCode && orderStatus?.data?.status !== "PENDING" && orderStatus?.data?.status !== "PAID") {
              // Failed

              // nếu order thất bại thì cập nhật trạng thái của bank history
              const paymentTransaction = await AppPaymentTransactionModel.findOne({
                where: { transaction_id: orderStatus.data.orderCode }
              });

              if (paymentTransaction) {
                paymentTransaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.ERROR;
                await paymentTransaction.save();
              }

              console.log(`Order ${orderCode} failed. Stopping task for transId: ${transId}`);
              if (PAYMENT_TASK.DEPOSIT[transId] && PAYMENT_TASK.DEPOSIT[transId].stopTask) {
                PAYMENT_TASK.DEPOSIT[transId].stopTask();
              }
              return;
            }

          }

        } catch (error) {
          console.error(`Error checking order ${orderCode} for transId: ${transId}:`, error);
        }
      }, 5000); // 5 giây = 5000ms

      // Lưu task và stopTask function vào global object
      PAYMENT_TASK.DEPOSIT[transId] = {
        task,
        orderCode,
        createTime: new Date(),
        stopTask: () => {
          if (task && PAYMENT_TASK.DEPOSIT[transId]) {
            clearInterval(task);
            delete PAYMENT_TASK.DEPOSIT[transId];
            console.log(`Task stopped for transId: ${transId}`);
          }
        }
      };

      console.log(`Created payment check task for transId: ${transId}, orderCode: ${orderCode}`);
      return PAYMENT_TASK.DEPOSIT[transId];
    },

    stopTask: (transId) => {
      if (PAYMENT_TASK.DEPOSIT[transId] && PAYMENT_TASK.DEPOSIT[transId].stopTask) {
        PAYMENT_TASK.DEPOSIT[transId].stopTask();
      }
    },

    getAllTasks: () => {
      return Object.keys(PAYMENT_TASK.DEPOSIT).map(transId => ({
        transId,
        orderCode: PAYMENT_TASK.DEPOSIT[transId].orderCode,
        createTime: PAYMENT_TASK.DEPOSIT[transId].createTime
      }));
    }
  }
}
