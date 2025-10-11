const router = require("express").Router();
// // Middwares include here
const _Controller = require("@Controllers/http/app/payment/deposit.controller");

// DEPOSIT
router.route("/config").get((req, res) => _Controller.GetConfig(req, res));
router.route("/bank-auto").post((req, res) => _Controller.Bank.Auto.CreateTransaction(req, res));
// router.route("/bank-manual").post((req, res) => _Controller.CreateTransactionBankManual(req, res));

router.route("/qrcode-auto").post((req, res) => _Controller.QrCode.Auto.CreateTransaction(req, res));
// router.route("/qrcode-manual").post((req, res) => _Controller.QrCode.Manual.CreateTransaction(req, res));

router.route("/usdt-auto").post((req, res) => _Controller.Usdt.Auto.CreateTransaction(req, res));
// router.route("/usdt-manual").post((req, res) => _Controller.Usdt.Manual.CreateTransaction(req, res));
module.exports = router;
