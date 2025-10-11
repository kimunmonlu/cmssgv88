const router = require("express").Router();
// // Middwares include here
const _Controller = require("@Controllers/http/cms/payment/withdraw.controller");
const authPerms = require("@Middlewares/cms/authPerms.middleware");

// DEPOSIT
router.route("/withdraw-list")
       .get([authPerms(["view_cms_withdraw_list"])], (req, res) => _Controller.GetWithdrawList(req, res))
       .post([authPerms(["update_cms_withdraw_order"])], (req, res) => _Controller.UpdateWithdrawOrder(req, res));

module.exports = router;
