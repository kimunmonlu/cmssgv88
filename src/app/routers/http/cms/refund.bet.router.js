const router = require("express").Router();
const _controller = require("@Controllers/http/cms/refund.bet.controller");
const authPerms = require("@Middlewares/cms/authPerms.middleware");

router.route("/user/list").get([authPerms(["view_refund_bet_user_list"])], (req, res) => _controller.ListRefundBetUser(req, res));
router.route("/user/config")
       .get([authPerms(["view_refund_bet_user_config"])], (req, res) => _controller.GetConfigRefundBetUser(req, res))
       .post([authPerms(["update_refund_bet_user_config"])], (req, res) => _controller.UpdateConfigRefundBetUser(req, res));


router.route("/agent/list").get([authPerms(["view_refund_bet_agent_list"])], (req, res) => _controller.ListRefundBetAgent(req, res));
router.route("/agent/config")
       .get([authPerms(["view_refund_bet_agent_config"])], (req, res) => _controller.GetConfigRefundBetAgent(req, res))
       .post([authPerms(["update_refund_bet_agent_config"])], (req, res) => _controller.UpdateConfigRefundBetAgent(req, res));

module.exports = router;
