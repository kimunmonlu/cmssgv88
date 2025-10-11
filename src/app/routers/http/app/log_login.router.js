const express = require("express");
const router = express.Router();

const AuthMiddleware = require("@Middlewares/app/authToken.middleware");
const LogLoginController = require("@Controllers/http/app/log_login.controller");

// router.get("/my-history", AuthMiddleware.CheckToken, LogLoginController.GetMyLoginHistory);
// router.get("/my-history-with-user", AuthMiddleware.CheckToken, LogLoginController.GetMyLoginHistoryWithUserInfo);

module.exports = router;

