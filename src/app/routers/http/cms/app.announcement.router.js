const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
// Middwares include here

const _controller = require("@Controllers/http/cms/app.announcement.controller");

router.route("/")
       .get([authPerms(["view_app_announcement_list"])], (req, res) => _controller.GetListAnnouncement(req, res))
       .post([authPerms(["send_app_announcement"])], (req, res) => _controller.CreateAnnouncement(req, res));

router.route("/info/:id").get([authPerms(["view_app_announcement_info"])], (req, res) =>
       _controller.GetAnnouncementInfo(req, res),
);

// router.route("/update/:id")
//     .post([
//         authPerms(["update_app_announcement"]),
//     ], (req, res) => _controller.UpdateAnnouncement(req, res));

router.route("/delete/:id").post([authPerms(["delete_app_announcement"])], (req, res) =>
       _controller.DeleteAnnouncement(req, res),
);

module.exports = router;
