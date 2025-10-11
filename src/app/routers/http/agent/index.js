const router = require("express").Router();
const authToken = require("@Middlewares/agent/authToken.middleware");

router.use("/auth", require("./auth.router"));
router.use("/user", authToken, require("./user.router"));
router.use("/report", authToken, require("./report.router"));
router.use("/game", authToken, require("./game.router"));
router.use("/refund-bet", authToken, require("./refund.bet.router"));

module.exports = router;
