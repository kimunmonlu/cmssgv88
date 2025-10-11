const router = require("express").Router();
// const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _Controller = require("@Controllers/http/cms/app.setting.controller");
const authPerms = require("@Middlewares/cms/authPerms.middleware");

router.route("/")
       .get([authPerms(["view_cms_setting_list"])], (req, res) => _Controller.ListSetting(req, res))
       .post([authPerms(["create_cms_setting"])], (req, res) => _Controller.CreateSetting(req, res));

router.route("/update/:id").post([authPerms(["update_cms_setting"])], (req, res) =>
       _Controller.UpdateSetting(req, res),
);

router.route("/delete/:id").post([authPerms(["delete_cms_setting"])], (req, res) =>
       _Controller.DeleteSetting(req, res),
);

module.exports = router;
