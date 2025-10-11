const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _SicboController = require("@Controllers/http/cms/games/sicbo");
const _SicboHistoryController = require("@Controllers/http/cms/games/sicbo/history.controller");

router.route("/")
       .get([authPerms(["view_cms_sicbo_room_list"])], (req, res) => _SicboController.ListRoom(req, res))
       .post([authPerms(["create_cms_sicbo_room"])], (req, res) => _SicboController.CreateRoom(req, res));

router.route("/set-room-info").post([authPerms(["update_cms_sicbo_room_info"])], (req, res) =>
       _SicboController.SetRoomInfo(req, res),
);

router.route("/set-room-dealer").post([authPerms(["set_cms_sicbo_room_dealer"])], (req, res) =>
       _SicboController.SetRoomDealer(req, res),
);

router.route("/set-room-owner").post([authPerms(["set_cms_sicbo_room_owner"])], (req, res) =>
       _SicboController.SetRoomOwner(req, res),
);

router.route("/set-room-owner-balance").post([authPerms(["set_cms_sicbo_room_owner_balance"])], (req, res) =>
       _SicboController.SetRoomOwnerBalance(req, res),
);

router.route("/history-bet").get([authPerms(["view_cms_sicbo_history_bet"])], (req, res) =>
       _SicboHistoryController.HistoryBet(req, res),
);

router.route("/history-bet-detail").get([authPerms(["view_cms_sicbo_history_bet"])], (req, res) =>
       _SicboHistoryController.HistoryBetDetailByBetDoor(req, res),
);

router.route("/get-room-user").get([authPerms(["view_cms_sicbo_room_user"])], (req, res) =>
       _SicboController.GetRoomUser(req, res),
);

router.route("/reset-session").post([authPerms(["reset_cms_sicbo_session"])], (req, res) =>
       _SicboController.ResetSession(req, res),
);

router.route("/set-room-open").post([authPerms(["set_cms_sicbo_room_open"])], (req, res) =>
       _SicboController.SetRoomOpen(req, res),
);

router.route("/set-room-close").post([authPerms(["set_cms_sicbo_room_close"])], (req, res) =>
       _SicboController.SetRoomClose(req, res),
);

router.route("/get-list-contractor-register").get(
       [authPerms(["view_cms_sicbo_list_contractor_register"])],
       (req, res) => _SicboController.GetListContractorRegister(req, res),
);

router.route("/get-list-balance-fluct-room").get([authPerms(["view_cms_sicbo_list_balance_fluct_room"])], (req, res) =>
       _SicboHistoryController.GetListBalanceFluctRoom(req, res),
);

router.route("/get-list-contractor-bet/:room_code/:contractor_username").get(
       [authPerms(["view_cms_sicbo_list_contractor_bet"])],
       (req, res) => _SicboHistoryController.GetListContractorBet(req, res),
);

router.route("/get-session-list").get([authPerms(["view_cms_sicbo_session_list"])], (req, res) =>
       _SicboHistoryController.GetHistorySesion(req, res),
);

router.route("/cancel-session").post([authPerms(["cancel_cms_sicbo_session"])], (req, res) =>
       _SicboController.CancelSession(req, res),
);

//== manager realtime current session ===/

// bắt đầu phiên
router.route("/manager-session/start-session").post([authPerms(["manager_start_cms_sicbo_session"])], (req, res) =>
       _SicboController.ManagerSession.StartSession(req, res),
);

// dừng phiên
router.route("/manager-session/stop-session").post([authPerms(["manager_stop_cms_sicbo_session"])], (req, res) =>
       _SicboController.ManagerSession.StopSession(req, res),
);

// kết thúc phiên sớm
router.route("/manager-session/ends-early").post([authPerms(["manager_set_ends_early_cms_sicbo_session"])], (req, res) =>
       _SicboController.ManagerSession.SetEndsEarlySession(req, res),
);

module.exports = router;
