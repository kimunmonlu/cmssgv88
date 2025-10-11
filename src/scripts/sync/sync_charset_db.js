require("module-alias/register");
const env = require("@Configs/env");
const { Sequelize } = require("sequelize");

// Khởi tạo Sequelize, chỉnh lại thông số kết nối của bạn
const sequelize = new Sequelize(env.MYSQL_DATABASE, env.MYSQL_USERNAME, env.MYSQL_PASSWORD, {
       host: env.MYSQL_HOST,
       port: env.MYSQL_PORT,
       dialect: "mysql",
       define: {
              charset: "utf8mb4",
              collate: "utf8mb4_unicode_ci",
              timestamps: true,
       },
});

async function convertAllTablesCharset() {
       // 1. Lấy danh sách bảng trong database
       const [tables] = await sequelize.query(`
    SELECT TABLE_NAME FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE';
  `);

       // 2. Duyệt từng bảng và chạy lệnh ALTER TABLE
       for (const row of tables) {
              const tableName = row.TABLE_NAME;
              console.log(`Converting table ${tableName} ...`);

              try {
                     await sequelize.query(`
        ALTER TABLE \`${tableName}\`
        CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
      `);
                     console.log(`Table ${tableName} converted successfully.`);
              } catch (error) {
                     console.error(`Error converting table ${tableName}:`, error);
              }
       }
}

async function main() {
       try {
              await sequelize.authenticate();
              console.log("Connection has been established successfully.");

              // Sync database (không drop bảng)
              // await sequelize.sync();

              // Chạy convert charset + collation cho tất cả bảng
              await convertAllTablesCharset();

              console.log("All tables converted.");
       } catch (error) {
              console.error("Unable to connect to the database:", error);
       } finally {
              await sequelize.close();
       }
}

main();
