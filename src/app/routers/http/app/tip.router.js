const router = require("express").Router();
const _Controller = require("@Controllers/http/app/tip.controller");
// // Middwares include here

router.route("/tip-list").get((req, res) => _Controller.GetTipList(req, res));

module.exports = router;
