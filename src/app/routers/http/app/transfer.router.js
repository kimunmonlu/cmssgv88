const router = require("express").Router();
const _Controller = require("@Controllers/http/app/transfer.controller");
// // Middwares include here

router.route("/transfer-list").get((req, res) => _Controller.GetTransferList(req, res));

module.exports = router;
