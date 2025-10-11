const GameApiService = require("@Services/game_api/game_api.service");

module.exports = {
       Balance: async (req, res) => GameApiService.Webhook.Balance(req, res),
       Withdraw: async (req, res) => GameApiService.Webhook.Withdraw(req, res),
       Deposit: async (req, res) => GameApiService.Webhook.Deposit(req, res),
       Transfer: async (req, res) => GameApiService.Webhook.Transfer(req, res),
       Rollback: async (req, res) => GameApiService.Webhook.Rollback(req, res),
       Cancel: async (req, res) => GameApiService.Webhook.Cancel(req, res),
       Pushbet: async (req, res) => GameApiService.Webhook.Pushbet(req, res),
       Pushbetdata: async (req, res) => GameApiService.Webhook.Pushbetdata(req, res),
};
