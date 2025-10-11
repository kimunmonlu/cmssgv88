const router = require("express").Router();
const authToken = require("@Middlewares/cms/authToken.middleware");

router.use("/auth", require("./auth.router"));
router.use("/app-user", authToken, require("./app.user.router"));
router.use("/app-transfer", authToken, require("./app.transfer.router"));

router.use("/app-message", authToken, require("./app.message.router"));
router.use("/app-announcement", authToken, require("./app.announcement.router"));

router.use("/app-permission", authToken, require("./app.permission.router"));
router.use("/cms-perms", authToken, require("./cms.permission.router"));
router.use("/dealer", authToken, require("./dealer.router"));
router.use("/game", authToken, require("./game.router"));
router.use("/payment", authToken, require("./payment.router"));
router.use("/setting", authToken, require("./setting.router"));

router.use("/cms-user", authToken, require("./cms.user.router"));

router.use("/agent", authToken, require("./agent"));

router.use("/report", authToken, require("./cms.report.router"));

router.use("/refund-bet", authToken, require("./refund.bet.router"));

router.use("/event", authToken, require("./event.router"));

module.exports = router;
