const router = require("express").Router();
// Middwares include here
const authToken = require("@Middlewares/app/authToken.middleware");

const AuthController = require("@Controllers/http/app/auth.controller");

router.route("/session")
       .get((req, res) => AuthController.ValidateToken(req, res))
       .post(authToken, (req, res) => AuthController.RefeshToken(req, res));

router.route("/login").post((req, res) => AuthController.LoginAccount(req, res));

router.route("/register").post((req, res) => AuthController.RegisterAccount(req, res));

router.route("/change-password").post(authToken, (req, res) => AuthController.ChangePassword(req, res));

router.route("/get-otp-forgot-password").post((req, res) => AuthController.GetOtpWithAccount(req, res));

router.route("/recover-password").post((req, res) => AuthController.RecoverPassword(req, res));

module.exports = router;
