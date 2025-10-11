const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _XocdiaController = require("@Controllers/http/cms/games/xocdia");
const _XocdiaHistoryController = require("@Controllers/http/cms/games/xocdia/history.controller");

router.route("/")
       .get([authPerms(["view_cms_xocdia_room_list"])], (req, res) => _XocdiaController.ListRoom(req, res))
       .post([authPerms(["create_cms_xocdia_room"])], (req, res) => _XocdiaController.CreateRoom(req, res));

// router.route("/set-room-password")
//     .post([], (req, res) => _XocdiaController.SetRoomPasswd(req, res));

router.route("/set-room-info").post([authPerms(["update_cms_xocdia_room_info"])], (req, res) =>
       _XocdiaController.SetRoomInfo(req, res),
);

router.route("/set-room-dealer").post([authPerms(["set_cms_xocdia_room_dealer"])], (req, res) =>
       _XocdiaController.SetRoomDealer(req, res),
);

router.route("/set-room-owner").post([authPerms(["set_cms_xocdia_room_owner"])], (req, res) =>
       _XocdiaController.SetRoomOwner(req, res),
);

router.route("/set-room-owner-balance").post([authPerms(["set_cms_xocdia_room_owner_balance"])], (req, res) =>
       _XocdiaController.SetRoomOwnerBalance(req, res),
);

router.route("/history-bet").get([authPerms(["view_cms_xocdia_history_bet"])], (req, res) =>
       _XocdiaHistoryController.HistoryBet(req, res),
);

router.route("/history-bet-detail").get([authPerms(["view_cms_xocdia_history_bet"])], (req, res) =>
       _XocdiaHistoryController.HistoryBetDetailByBetDoor(req, res),
);

router.route("/get-room-user").get([authPerms(["view_cms_xocdia_room_user"])], (req, res) =>
       _XocdiaController.GetRoomUser(req, res),
);

router.route("/reset-session").post([authPerms(["reset_cms_xocdia_session"])], (req, res) =>
       _XocdiaController.ResetSession(req, res),
);

router.route("/set-room-open").post([authPerms(["set_cms_xocdia_room_open"])], (req, res) =>
       _XocdiaController.SetRoomOpen(req, res),
);

router.route("/set-room-close").post([authPerms(["set_cms_xocdia_room_close"])], (req, res) =>
       _XocdiaController.SetRoomClose(req, res),
);

router.route("/get-list-contractor-register").get(
       [authPerms(["view_cms_xocdia_list_contractor_register"])],
       (req, res) => _XocdiaController.GetListContractorRegister(req, res),
);

router.route("/get-list-balance-fluct-room").get([authPerms(["view_cms_xocdia_list_balance_fluct_room"])], (req, res) =>
       _XocdiaHistoryController.GetListBalanceFluctRoom(req, res),
);

router.route("/get-list-contractor-bet/:room_code/:contractor_username").get(
       [authPerms(["view_cms_xocdia_list_contractor_bet"])],
       (req, res) => _XocdiaHistoryController.GetListContractorBet(req, res),
);

router.route("/get-session-list").get([authPerms(["view_cms_xocdia_session_list"])], (req, res) =>
       _XocdiaHistoryController.GetHistorySesion(req, res),
);

router.route("/cancel-session").post([authPerms(["cancel_cms_xocdia_session"])], (req, res) =>
       _XocdiaController.CancelSession(req, res),
);

//== manager realtime current session ===/

// bắt đầu phiên
router.route("/manager-session/start-session").post([authPerms(["manager_start_cms_xocdia_session"])], (req, res) =>
       _XocdiaController.ManagerSession.StartSession(req, res),
);

// dừng phiên
router.route("/manager-session/stop-session").post([authPerms(["manager_stop_cms_xocdia_session"])], (req, res) =>
       _XocdiaController.ManagerSession.StopSession(req, res),
);

// kết thúc phiên sớm
router.route("/manager-session/ends-early").post([authPerms(["manager_set_ends_early_cms_xocdia_session"])], (req, res) =>
       _XocdiaController.ManagerSession.SetEndsEarlySession(req, res),
);

module.exports = router;
