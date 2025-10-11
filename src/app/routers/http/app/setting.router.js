const router = require("express").Router();
const _Controller = require("@Controllers/http/app/setting.controller");
// Middwares include here

router.route("/").get((req, res) => _Controller.GetAppSetting(req, res));

module.exports = router;
