const requestIP = require("ip");
const { v1: uuidv1, v4: uuidv4 } = require("uuid");

const expressHeaderClientIp = function (req, res, next) {
       req.headers["clientIp"] = requestIP.address();
       next();
};

const expressRequestId = function (req, res, next) {
       req.headers["request-id"] = uuidv4();
       next();
};

module.exports = {
       expressRequestId,
       expressHeaderClientIp,
};
