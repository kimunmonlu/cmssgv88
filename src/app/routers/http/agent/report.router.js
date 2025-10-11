const router = require("express").Router();
const _controller = require("@Controllers/http/agent/report.controller");

router.route("/").get((req, res) => _controller.Overview(req, res));

module.exports = router;
