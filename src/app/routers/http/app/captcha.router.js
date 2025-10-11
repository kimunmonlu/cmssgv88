const router = require("express").Router();
// Middwares include here

const CaptchaController = require("@Controllers/http/app/captcha.controller");

router.route("/").post((req, res) => CaptchaController.CreateCaptcha(req, res));

module.exports = router;
