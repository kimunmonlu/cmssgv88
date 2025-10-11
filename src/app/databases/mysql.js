"use strict";

const Sequelize = require("sequelize");

const {
       ENV_ENVIROMENT,
       MYSQL_HOST,
       MYSQL_PORT,
       MYSQL_DATABASE,
       MYSQL_USERNAME,
       MYSQL_PASSWORD,
       MYSQL_LOG_QUERY,
} = require("@Configs/env");

const connection = new Sequelize(MYSQL_DATABASE, MYSQL_USERNAME, MYSQL_PASSWORD, {
       host: MYSQL_HOST,
       port: parseInt(MYSQL_PORT),
       dialect: "mysql",
       dialectOptions: {
              connectTimeout: 30000,
              decimalNumbers: true,
              charset: "utf8mb4",
       },
       pool: {
              // max: 100,
              // min: 1,
              // acquire: 30000,
              // idle: 3600000,
              max: 20,         // tăng số lượng connection tối đa
              min: 0,
              acquire: 30000,  // thời gian chờ tối đa (ms) để lấy connection
              idle: 10000      // thời gian tối đa một connection nhàn rỗi trước khi bị đóng
       },
       timezone: "+07:00",
       logging: (str) => (MYSQL_LOG_QUERY === "true" ? console.log(str) : null),
       logQueryParameters: true,
       define: {
              charset: "utf8mb4",
              collate: "utf8mb4_unicode_ci",
              timestamps: true,
       },
});

module.exports = connection;
