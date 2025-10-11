const router = require("express").Router();
// Middwares include here
const authToken = require("@Middlewares/app/authToken.middleware");

const GameApiController = require("@Controllers/http/app/game_api.controller");
const GameTransferController = require("@Controllers/http/app/game_transfer.controller");

// API tương thích với backend-tcg
router.route("/game-available").get((req, res) => GameApiController.gameAvailable(req, res));
router.route("/subnames").get((req, res) => GameApiController.subnames(req, res));
router.route("/games/:provider").get((req, res) => GameApiController.gamesByProvider(req, res));

// Endpoints tương tự backend-tcg
router.route("/launchgame/:id").get(authToken, (req, res) => GameApiController.LaunchGameByID(req, res));
router.route("/wallets/:id").get(authToken, (req, res) => GameTransferController.GetGameBalance(req, res));
router.route("/wallet-transfer").post(authToken, (req, res) => GameTransferController.WalletTransfer(req, res));

router.route("/debug-game-data").get((req, res) => GameApiController.DebugGameData(req, res));

router.route("/fetch-icon-game").get((req, res) => GameApiController.FetchIconGame(req, res));

router.route("/game-list").get(authToken, (req, res) => GameApiController.GameList(req, res));

router.route("/add-favorite").post(authToken, (req, res) => GameApiController.AddToFavorite(req, res));

router.route("/remove-favorite").post(authToken, (req, res) => GameApiController.RemoveFavorite(req, res));

router.route("/favorite-list").get(authToken, (req, res) => GameApiController.GetFavoriteList(req, res));

router.route("/launch-game").post(authToken, (req, res) => GameApiController.LaunchGame(req, res));

router.route("/host-game").post((req, res) => GameApiController.HostGame(req, res));

router.route("/game-page").get((req, res) => GameApiController.GamePage(req, res));

module.exports = router;
