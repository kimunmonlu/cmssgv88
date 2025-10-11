module.exports = {
       BOOLEAN_ENUM: {
              TRUE: true,
              FALSE: false,
       },
       GATE_NAME_ENUM: {
              BANK: "bank",
              QRCODE: "qrcode",
              WALLET: "wallet",
              USDT: "usdt",
       },
       GATE_TYPE_ENUM: {
              MANUAL: "manual",
              AUTO: "auto",
       },
       GATE_STATUS_ENUM: {
              ACTIVE: "active",
              INACTIVE: "inactive",
       },
       BANK_STATUS_ENUM: {
              ACTIVE: "active",
              INACTIVE: "inactive",
       },
       TRANSACTION_TYPE_ENUM: {
              DEPOSIT: "deposit",
              WITHDRAW: "withdraw",
       },
       TRANSACTION_STATUS_ENUM: {
              SUCCESS: "success",
              PENDING: "pending",
              PROCESSING: "processing",
              ERROR: "error",
              TIMEOUT: "timeout",
              ERROR_EXCEPTION: "error_exception",
       },
};
