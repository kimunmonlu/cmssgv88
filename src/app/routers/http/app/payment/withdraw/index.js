const router = require("express").Router();
// // Middwares include here
const _Controller = require("@Controllers/http/app/payment/withdraw.controller");

// WITHDRAW
router.route("/config").get((req, res) => _Controller.GetConfig(req, res));

router.route("/bank-manual").post((req, res) => _Controller.Bank.Manual.CreateTransaction(req, res));

module.exports = router;
