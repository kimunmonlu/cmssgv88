const router = require("express").Router();
const authPerms = require("@Middlewares/app/authPerms.middleware");

const UserController = require("@Controllers/http/app/user.controller");

router.route("/").get([authPerms(["view_user_list"])], (req, res) => UserController.GetListUsers(req, res));

router.route("/check-valid-nickname").get((req, res) => UserController.CheckValidNickname(req, res));

router.route("/:id")
       .get((req, res) => UserController.GetUserInfo(req, res))
       .put((req, res) => UserController.UserAction.UpdateUserInfo(req, res))
       .delete((req, res) => UserController.UserAction.DeleteUser(req, res));

module.exports = router;
