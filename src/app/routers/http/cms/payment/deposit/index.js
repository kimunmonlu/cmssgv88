const router = require("express").Router();
// // Middwares include here
const _Controller = require("@Controllers/http/cms/payment/deposit.controller");
const authPerms = require("@Middlewares/cms/authPerms.middleware");

// DEPOSIT
router.route("/deposit-list").get([authPerms(["view_cms_deposit_list"])], (req, res) =>
       _Controller.GetDepositList(req, res),
);

module.exports = router;
