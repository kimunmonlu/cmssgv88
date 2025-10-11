const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
// Middwares include here

const _controller = require("@Controllers/http/cms/app.message.controller");

router.route("/")
       .get([authPerms(["view_app_message_list"])], (req, res) => _controller.GetListMessage(req, res))
       .post([authPerms(["send_app_message"])], (req, res) => _controller.CreateMessage(req, res));

router.route("/info/:id").get([authPerms(["view_app_message_info"])], (req, res) =>
       _controller.GetMessageInfo(req, res),
);

router.route("/update/:id").post([authPerms(["update_app_message"])], (req, res) =>
       _controller.UpdateMessage(req, res),
);

router.route("/delete/:id").post([authPerms(["delete_app_message"])], (req, res) =>
       _controller.DeleteMessage(req, res),
);

module.exports = router;
