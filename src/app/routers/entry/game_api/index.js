const router = require("express").Router();
const middware = require("@Middlewares/game_api");
const _Controller = require("@Controllers/entry/game_api");

router.get("/", (req, res) => res.send("ok"));

router.post("/balance", middware, (req, res) => _Controller.Balance(req, res));

router.post("/withdraw", middware, (req, res) => _Controller.Withdraw(req, res));

router.post("/deposit", middware, (req, res) => _Controller.Deposit(req, res));

router.post("/transfer", middware, (req, res) => _Controller.Transfer(req, res));

router.post("/rollback", middware, (req, res) => _Controller.Rollback(req, res));

router.post("/cancel", middware, (req, res) => _Controller.Cancel(req, res));

router.post("/pushbet", middware, (req, res) => _Controller.Pushbet(req, res));

router.post("/pushbetdata", middware, (req, res) => _Controller.Pushbetdata(req, res));

module.exports = router;
