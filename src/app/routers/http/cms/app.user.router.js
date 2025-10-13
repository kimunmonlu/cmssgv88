const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _controller = require("@Controllers/http/cms/app.user.controller");
const _updateLogController = require("@Controllers/http/cms/app.user_update_log.controller");

router.route("/").get([authPerms(["view_app_user_list"])], (req, res) => _controller.GetListAppUsers(req, res));

router.route("/info/:id")
       .get([authPerms(["view_app_user_info"])], (req, res) => _controller.GetUserInfo(req, res))
       .post([authPerms(["update_app_user_info"])], (req, res) => _controller.Action.UpdateUserInfo(req, res))
       .delete([authPerms(["delete_app_user"])], (req, res) => _controller.Action.DeleteUser(req, res));

router.route("/info/:id/avatar").post([authPerms(["update_app_user_info"])], (req, res) =>
       _controller.Action.UpdateUserAvatar(req, res),
);

router.route("/info/:id/change-password").post([authPerms(["update_app_user_info"])], (req, res) =>
       _controller.Action.UpdateUserPassword(req, res),
);

router.route("/info/:id/kick-auth").get([authPerms(["update_app_user_info"])], (req, res) =>
       _controller.Action.KickAuthen(req, res),
);

router.route("/update-user-balance/:id").post([authPerms(["update_app_user_balance"])], (req, res) =>
       _controller.Action.UpdateUserBalance(req, res),
);

router.route("/dealer").get([authPerms(["view_app_user_list"])], (req, res) => _controller.GetListAppDealers(req, res));

router.route("/tip-history").get([authPerms(["view_app_user_tip_history"])], (req, res) =>
       _controller.GetUserTipHistory(req, res),
);

router.route("/get-list-balance-fluct").get([authPerms(["view_app_user_balance_fluct"])], (req, res) =>
       _controller.GetListBalanceFluct(req, res),
);

// User Update History Routes
router.route("/info/:id/update-history")
       .get([authPerms(["view_app_user_info"])], (req, res) =>
              _updateLogController.GetUserUpdateHistory(req, res)
       );

router.route("/info/:id/update-history/:field_name")
       .get([authPerms(["view_app_user_info"])], (req, res) =>
              _updateLogController.GetFieldUpdateHistory(req, res)
       );

router.route("/info/:id/latest-update/:field_name")
       .get([authPerms(["view_app_user_info"])], (req, res) =>
              _updateLogController.GetLatestFieldUpdate(req, res)
       );

module.exports = router;
