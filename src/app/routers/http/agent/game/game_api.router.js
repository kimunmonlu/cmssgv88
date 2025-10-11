const router = require("express").Router();
const _GameApiController = require("@Controllers/http/agent/games/game_api");

router.route("/history_bet").get((req, res) => _GameApiController.ListHistory(req, res));

module.exports = router;
