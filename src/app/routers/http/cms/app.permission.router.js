const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _controller = require("@Controllers/http/cms/app.permission.controller");

router.route("/").get([], (req, res) => _controller.ListPermSystem(req, res));

router.route("/groups").get([authPerms(["view_app_permission_group_list"])], (req, res) =>
       _controller.ListGroups(req, res),
);

router.route("/groups/:id")
       .get([authPerms(["view_app_permission_group_info"])], (req, res) => _controller.GetGroupInfo(req, res))
       .put([authPerms(["update_app_permission_group_info"])], (req, res) =>
              _controller.Action.UpdateGroupInfo(req, res),
       )
       .delete([authPerms(["delete_app_permission_group"])], (req, res) => _controller.Action.DeleteGroup(req, res));

router.route("/permissions")
       .get([authPerms(["view_app_permission_allow_list"])], (req, res) => _controller.ListPermissions(req, res))
       .post([authPerms(["create_app_permission_allow"])], (req, res) => _controller.Action.CreatePerm(req, res));

router.route("/permissions/:id")
       .get([authPerms(["view_app_permission_allow_info"])], (req, res) => _controller.GetPermissionInfo(req, res))
       .put([authPerms(["update_app_permission_allow_info"])], (req, res) =>
              _controller.Action.UpdatePermissionInfo(req, res),
       )
       .delete([authPerms(["delete_app_permission_allow"])], (req, res) =>
              _controller.Action.DeletePermission(req, res),
       );

module.exports = router;
