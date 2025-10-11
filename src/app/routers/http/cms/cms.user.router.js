const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _controller = require("@Controllers/http/cms/cms.account.controller");

router.route("/").get([authPerms(["view_cms_user_list"])], (req, res) => _controller.ListAccount(req, res));

router.route("/create").post([authPerms(["create_cms_user"])], (req, res) => _controller.CreateAccount(req, res));

router.route("/update/:id").post([authPerms(["update_cms_user"])], (req, res) => _controller.UpdateAccount(req, res));

router.route("/change-password/:id").post([authPerms(["change_password_cms_user"])], (req, res) =>
       _controller.UpdatePassword(req, res),
);

router.route("/update-permission/:id").post([authPerms(["update_cms_user_permission"])], (req, res) =>
       _controller.UpdatePermission(req, res),
);

module.exports = router;
