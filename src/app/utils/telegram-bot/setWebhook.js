const env = require("@Env");
const axios = require("axios");
const assert = require("assert");
const config = require("@Configs/lib/telegram/config");

assert(env.TELEGRAM_BOT_TOKEN, "TELEGRAM_BOT_TOKEN configuration is required.");

module.exports = async (ws, app) => {
       try {
              const webhookUrl = `${env.SERVER_URL}/entry/telegram`;
              let setWebhook = await axios({
                     method: "get",
                     maxBodyLength: Infinity,
                     url: `${env.ENV_ENVIROMENT === "production" ? config.PRODUCTION : config.DEVELOPMENT}/bot${env.TELEGRAM_BOT_TOKEN}/setWebhook?url=${webhookUrl}&allowed_updates=["callback_query","message"]`,
                     headers: {},
              });
              setWebhook = setWebhook.data;
              if (!setWebhook.ok) {
                     console.log(setWebhook);
                     console.log(
                            "Telegram Webhook: Can't set webhook '" + webhookUrl + "' for telegram, please try again.",
                     );
              }
       } catch (e) {
              console.log("Telegram Webhook: " + e.message);
       }
};
