const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _Controller = require("@Controllers/http/cms/event/first_deposit.controller");

router.route("/list").get([authPerms(["view_cms_event_first_deposit_list"])], (req, res) =>
       _Controller.List(req, res),
);

module.exports = router;
