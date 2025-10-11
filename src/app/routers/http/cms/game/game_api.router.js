const router = require("express").Router();
const authPerms = require("@Middlewares/cms/authPerms.middleware");
const _GameApiController = require("@Controllers/http/cms/games/game_api");

router.route("/history_bet").get([authPerms(["view_cms_game_api_history"])], (req, res) =>
       _GameApiController.ListHistory(req, res),
);

router.route("/game_list").get([authPerms(["view_cms_game_api_game_list"])], (req, res) =>
       _GameApiController.GameList(req, res),
);

router.route("/game_detail/:id").get([authPerms(["view_cms_game_api_game_list"])], (req, res) =>
       _GameApiController.Action.GetDetail(req, res),
);

router.route("/create").post([authPerms(["create_cms_game_api_game_list"])], (req, res) =>
       _GameApiController.Action.Create(req, res),
);

router.route("/update").post([authPerms(["update_cms_game_api_game_list"])], (req, res) =>
       _GameApiController.Action.Update(req, res),
);

router.route("/delete").post([authPerms(["delete_cms_game_api_game_list"])], (req, res) =>
       _GameApiController.Action.Delete(req, res),
);

module.exports = router;
