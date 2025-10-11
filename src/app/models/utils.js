const sequelize = require("@Databases/mysql");
// const fs = require('fs');
// const path = require('path');

/**
 * Ghi log rollback ra console hoặc file
 */
function logRollback(error, context = null) {
       const log = {
              time: new Date().toISOString(),
              context: context || "Unknown Transaction",
              message: error.message,
              stack: error.stack,
       };

       console.error("❌ TRANSACTION ROLLBACK:", log);

       //   // (Optional) Ghi vào file log
       //   const logPath = path.join(__dirname, '../logs/rollback.log');
       //   const logLine = `[${log.time}] [${log.context}] ${log.message}\n`;

       //   fs.appendFile(logPath, logLine, (err) => {
       //     if (err) console.error('🚫 Lỗi khi ghi file rollback.log:', err.message);
       //   });
}

module.exports = {
       /**
        * Thực thi 1 hàm logic trong transaction
        * @param {Function} callback - logic async cần transaction (nhận `transaction` làm tham số)
        * @returns {*} Kết quả trả về từ callback nếu thành công
        */
       withTransaction: async function (callback, context = null) {
              const transaction = await sequelize.transaction();
              try {
                     const result = await callback(transaction);
                     await transaction.commit();
                     return result;
              } catch (error) {
                     await transaction.rollback();
                     // console.error(`[ROLLBACK] [${context || 'Unnamed'}]`, error.message);
                     logRollback(error, context);
                     // throw error;
              }
       },
};
