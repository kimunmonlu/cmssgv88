const router = require("express").Router();
// Middwares include here
const authToken = require("@Middlewares/cms/authToken.middleware");

const _controller = require("@Controllers/http/cms/auth.controller");

router.route("/session")
       .get((req, res) => _controller.ValidateToken(req, res))
       .post((req, res) => _controller.RefeshToken(req, res));

router.route("/login").post((req, res) => _controller.LoginAccount(req, res));

router.route("/change-password").post(authToken, (req, res) => _controller.ChangePassword(req, res));

module.exports = router;
