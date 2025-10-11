const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");

module.exports = {
       createUniqueTransId: async (length = 13, type = "number", maxRetries = 10) => {
              let isUnique = false;
              let transactionId;
              let retryCount = 0;
              while (!isUnique && retryCount < maxRetries) {
                     transactionId = UTIL.makeid(length, type);
                     const existingTransaction = await AppPaymentTransactionModel.findOne({
                            where: { transaction_id: transactionId },
                     });
                     if (!existingTransaction) isUnique = true;
                     retryCount++;
              }
              if (!isUnique) return false;
              return transactionId;
       },
       CreateTransaction: async (transactionData) => {
              const transaction = await AppPaymentTransactionModel.create(transactionData);
              return transaction;
       },

       /*** helper */
       GetSatisPaymentUser: async (id) => {
              let sum = {
                     total_deposit_count: 0,
                     total_withdraw_count: 0,
                     total_deposit_amount: 0,
                     total_withdraw_amount: 0,
              };
              const transaction = await AppPaymentTransactionModel.findAll({
                     where: {
                            uid: id,
                            status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS,
                     },
                     attributes: [
                            "gate_type",
                            "transaction_type",
                            "regAmount",
                            "actAmount",
                            "recAmount",
                            "feeAmount",
                            "createdAt",
                     ],
              });
              if (transaction.length === 0) return sum;

              Promise.all(
                     transaction.map(async (item) => {
                            if (item.transaction_type === AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT) {
                                   sum.total_deposit_count++;
                                   sum.total_deposit_amount += item.recAmount;
                            }
                            if (item.transaction_type === AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.WITHDRAW) {
                                   sum.total_withdraw_count++;
                                   sum.total_withdraw_amount += item.regAmount;
                            }
                     }),
              );
              return sum;
       },
};
