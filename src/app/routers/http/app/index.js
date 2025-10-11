const router = require("express").Router();
const authToken = require("@Middlewares/app/authToken.middleware");

router.use("/", require("./main.router"));
router.use("/captcha", require("./captcha.router"));
router.use("/setting", require("./setting.router"));

router.use("/auth", require("./auth.router"));
router.use("/user", authToken, require("./user.router"));
router.use("/payment", require("./payment.router"));
router.use("/transfer", authToken, require("./transfer.router"));
router.use("/tip", authToken, require("./tip.router"));
router.use("/game-api", require("./game_api.router"));
router.use("/game-transfer", require("./game_transfer.router"));

module.exports = router;
