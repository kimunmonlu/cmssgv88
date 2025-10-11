const router = require("express").Router();
// Middwares include here

router.route("/").get((req, res) => {
       res.send("hello world!");
});

module.exports = router;
