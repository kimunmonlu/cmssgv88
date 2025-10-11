const router = require("express").Router();
const authToken = require("@Middlewares/app/authToken.middleware");
const _Controller = require("@Controllers/http/app/payment.controller");
// // Middwares include here

router.route("/bank-support-list").get((req, res) => _Controller.GetBankSupportList(req, res));
router.use("/deposit", authToken, require("./payment/deposit"));
router.use("/withdraw", authToken, require("./payment/withdraw"));
router.route("/finance-list").get(authToken, (req, res) => _Controller.GetFinanceList(req, res));

module.exports = router;
