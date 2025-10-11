const env = require("@Env");
const axios = require("axios");
const assert = require("assert");
const config = require("@Configs/lib/telegram/config");

assert(env.TELEGRAM_BOT_TOKEN, "TELEGRAM_BOT_TOKEN configuration is required.");

module.exports = {
       sendMessage: async (chat_id = null, message = null, opts = {}) => {
              if (!chat_id) return console.error(`Telegram Send Message Error: Missing 'chat_id'`);
              if (!message) return console.error(`Telegram Send Message Error: Missing 'message'`);

              try {
                     // Tạo các tham số tùy chọn nếu có
                     const options = new URLSearchParams();

                     if (opts.parse_mode) options.append("parse_mode", opts.parse_mode);
                     if (opts.reply_markup) options.append("reply_markup", JSON.stringify(opts.reply_markup));

                     // Gửi yêu cầu đến Telegram API
                     const send = await axios({
                            method: "get",
                            maxBodyLength: Infinity,
                            url: `${env.ENV_ENVIROMENT === "production" ? config.PRODUCTION : config.DEVELOPMENT}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
                            params: {
                                   chat_id: chat_id,
                                   text: message,
                                   ...Object.fromEntries(options),
                            },
                     });

                     return send.data;
              } catch (error) {
                     console.error(
                            `Telegram Send Message Error: ${JSON.stringify(error.response?.data || error.message)}`,
                     );
              }
       },
};
