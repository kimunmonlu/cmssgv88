const router = require("express").Router();
const authToken = require("@Middlewares/app/authToken.middleware");

const GameTransferController = require("@Controllers/http/app/game_transfer.controller");

// Wallet Transfer - tương tự backend-tcg
router.route("/wallet-transfer").post(authToken, (req, res) => GameTransferController.WalletTransfer(req, res));

// Return All Points to Provider - tương tự backendauto
router.route("/return-point-all-to-provider").post(authToken, (req, res) => GameTransferController.ReturnAllPointsToProvider(req, res));

// Exit Game - tương tự backendauto
router.route("/exit-game").post(authToken, (req, res) => GameTransferController.ReturnAllPointsToProvider(req, res));

// Lấy số dư game - tương tự backend-tcg wallets
router.route("/wallets/:id").get(authToken, (req, res) => GameTransferController.GetGameBalance(req, res));

module.exports = router;
