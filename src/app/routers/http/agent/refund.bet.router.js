const router = require("express").Router();
const _controller = require("@Controllers/http/agent/refund.bet.controller");

// router.route("/user/list").get([authPerms(["view_refund_bet_user_list"])], (req, res) => _controller.ListRefundBetUser(req, res));
// router.route("/user/config")
//        .get([authPerms(["view_refund_bet_user_config"])], (req, res) => _controller.GetConfigRefundBetUser(req, res))
//        .post([authPerms(["update_refund_bet_user_config"])], (req, res) => _controller.UpdateConfigRefundBetUser(req, res));


router.route("/list").get((req, res) => _controller.ListRefundBetAgent(req, res));

module.exports = router;
