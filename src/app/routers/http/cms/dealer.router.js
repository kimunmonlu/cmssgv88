const router = require("express").Router();
const _controller = require("@Controllers/http/cms/dealer.controller");
const authPerms = require("@Middlewares/cms/authPerms.middleware");

router.route("/").get([authPerms(["view_delear_user_list"])], (req, res) => _controller.ListDealer(req, res));

router.route("/get-list-balance-fluct").get([authPerms(["view_delear_user_balance_fluct"])], (req, res) =>
       _controller.GetListBalanceFluct(req, res),
);

module.exports = router;
