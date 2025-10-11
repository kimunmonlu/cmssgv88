const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
// Middwares include here

const _controller = require("@Controllers/http/cms/app.transfer.controller");

router.route("/").get([authPerms(["view_app_transfer_list"])], (req, res) => _controller.GetListTransfer(req, res));

module.exports = router;
