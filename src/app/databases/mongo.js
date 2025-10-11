"use strict";

const mongoose = require('mongoose');
const assert = require('assert');
const {
       ENV_ENVIROMENT,
       MONGO_HOST,
       MONGO_PORT,
       MONGO_USERNAME,
       MONGO_PASSWORD,
       MONGO_DATABASE
} = require("@Configs/env");
require('mongoose-long')(mongoose); // INT 64bit

assert(ENV_ENVIROMENT, "MONGO_HOST configuration is required.");
assert(MONGO_HOST, "MONGO_PORT configuration is required.");
assert(MONGO_PORT, "MONGO_PORT configuration is required.");
assert(MONGO_DATABASE, "MONGO_DATABASE configuration is required.");
assert(MONGO_USERNAME, "MONGO_USERNAME configuration is required.");
assert(MONGO_PASSWORD, "MONGO_PASSWORD configuration is required.");

const options = {
       'url': `mongodb://${MONGO_HOST}:${MONGO_PORT}`,
       'options': {
              'user': `${MONGO_USERNAME}`,
              'pass': `${MONGO_PASSWORD}`,
              'dbName': `${MONGO_DATABASE}`,
              'useNewUrlParser': true,
              'useUnifiedTopology': true,
              'ssl': false,
              //'autoIndex':       false,
       }
};

// kết nối tới database
module.exports = mongoose.connect(options.url, options.options);