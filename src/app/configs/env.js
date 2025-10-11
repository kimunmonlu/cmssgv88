"use strict";

const dotenv = require("dotenv");
const assert = require("assert");
const path = require("path");

// environment file error should crash whole process
const isEnvFound = dotenv.config({ path: path.resolve(".env") });
if (isEnvFound.error) {
       throw new Error("Cannot find .env file!");
}

const {
       ENV_ENVIROMENT,
       SENTY_DSN,
       SERVER_PORT,
       SERVER_URL,
       SERVER_LOG_REQUEST,
       JWT_SCRET_KEY,
       JWT_EXPIRES_IN,
       JWT_REFRESH_EXPIRES_IN,
       APP_SECRET_KEY,
       MYSQL_HOST,
       MYSQL_PORT,
       MYSQL_DATABASE,
       MYSQL_USERNAME,
       MYSQL_PASSWORD,
       MYSQL_LOG_SYNC,
       MYSQL_LOG_QUERY,
       REDIS_HOST,
       REDIS_PORT,
       REDIS_PASSWORD,
       APP_NAME,
       APP_URL,
       TELEGRAM_BOT_TOKEN,
} = process.env;

assert(ENV_ENVIROMENT, "ENV_ENVIROMENT configuration is required.");
assert(SERVER_PORT, "PORT configuration is required.");
assert(SERVER_URL, "SERVER_URL configuration is required.");
assert(SERVER_LOG_REQUEST, "SERVER_LOG_REQUEST configuration is required.");
assert(JWT_SCRET_KEY, "JWT_SCRET_KEY configuration is required.");
assert(JWT_EXPIRES_IN, "JWT_EXPIRES_IN configuration is required.");
assert(JWT_REFRESH_EXPIRES_IN, "JWT_REFRESH_EXPIRES_IN configuration is required.");
assert(APP_SECRET_KEY, "APP_SECRET_KEY configuration is required.");
assert(MYSQL_HOST, "MYSQL_HOST configuration is required.");
assert(MYSQL_PORT, "MYSQL_PORT configuration is required.");
assert(MYSQL_USERNAME, "MYSQL_USERNAME configuration is required.");
assert(MYSQL_PASSWORD, "MYSQL_PASSWORD configuration is required.");
assert(MYSQL_DATABASE, "MYSQL_DATABASE configuration is required.");
assert(MYSQL_LOG_SYNC, "MYSQL_LOG_SYNC configuration is required.");
assert(MYSQL_LOG_QUERY, "MYSQL_LOG_QUERY configuration is required.");
assert(REDIS_HOST, "REDIS_HOST configuration is required.");
assert(REDIS_PORT, "REDIS_PORT configuration is required.");
assert(REDIS_PASSWORD, "REDIS_PASSWORD configuration is required.");

// module.exports = process.env; // for development mode

module.exports = {
       ENV_ENVIROMENT,
       SENTY_DSN,
       SERVER_PORT,
       SERVER_URL,
       SERVER_LOG_REQUEST,
       JWT_SCRET_KEY,
       JWT_EXPIRES_IN,
       JWT_REFRESH_EXPIRES_IN,
       APP_SECRET_KEY,
       MYSQL_HOST,
       MYSQL_PORT,
       MYSQL_DATABASE,
       MYSQL_USERNAME,
       MYSQL_PASSWORD,
       MYSQL_LOG_SYNC,
       MYSQL_LOG_QUERY,
       REDIS_HOST,
       REDIS_PORT,
       REDIS_PASSWORD,
       APP_NAME,
       APP_URL,
       TELEGRAM_BOT_TOKEN,
}; // for production mode
