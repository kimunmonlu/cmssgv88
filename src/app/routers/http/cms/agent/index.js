const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _controller = require("@Controllers/http/cms/agent/agent.controller");

router.route("/")
       .get([authPerms(["view_agent_user_list"])], (req, res) => _controller.GetListAgentUsers(req, res))
       .post([authPerms(["create_agent_user"])], (req, res) => _controller.CreateAgentUser(req, res));

router.route("/info/:id")
       .get([authPerms(["view_agent_user_info"])], (req, res) => _controller.GetAgentInfo(req, res))
       .post([authPerms(["update_agent_user_info"])], (req, res) => _controller.Action.UpdateAgentInfo(req, res))
       .delete([authPerms(["delete_agent_user"])], (req, res) => _controller.Action.DeleteAgent(req, res));

router.route("/info/:id/change-password").post([authPerms(["update_agent_user_info"])], (req, res) =>
       _controller.Action.UpdateAgentPassword(req, res),
);

router.route("/info/:id/config").post([authPerms(["update_agent_user_config"])], (req, res) =>
       _controller.Action.UpdateAgentConfig(req, res),
);

module.exports = router;
