const router = require("express").Router();
const _XocdiaHistoryController = require("@Controllers/http/agent/games/xocdia/history.controller");
const _XocdiaController = require("@Controllers/http/agent/games/xocdia");

router.route("/history-bet").get((req, res) =>
       _XocdiaHistoryController.HistoryBet(req, res),
);

router.route("/history-bet-detail").get((req, res) =>
       _XocdiaHistoryController.HistoryBetDetailByBetDoor(req, res),
);

router.route("/get-list-contractor-register").get((req, res) =>
       _XocdiaController.GetListContractorRegister(req, res),
);

router.route("/get-list-contractor-bet/:room_code/:contractor_username").get(
       (req, res) => _XocdiaHistoryController.GetListContractorBet(req, res),
);

module.exports = router;
