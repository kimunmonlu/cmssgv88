const router = require("express").Router();
// Middwares include here
// const authToken = require("@Middlewares/agent/authToken.middleware");

const _controller = require("@Controllers/http/agent/user.controller");

router.route("/").get((req, res) => _controller.GetListUsers(req, res));

module.exports = router;
