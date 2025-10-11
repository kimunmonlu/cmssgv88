const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _controller = require("@Controllers/http/cms/cms.report.controller");

router.route("/").get([authPerms(["view_cms_dashboard"])], (req, res) => _controller.Overview(req, res));

module.exports = router;
