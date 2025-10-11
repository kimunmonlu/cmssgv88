const { AppSettingModel } = require("@Models/setting/setting.model");

module.exports = {
       initConfig: async (socket) => {
              const [phone, zalo, facebook, youtube, telegramGroup, livechat, telegramBot, banner, news] =
                     await Promise.all([
                            AppSettingModel.getConfigFromDB("contact_phone"),
                            AppSettingModel.getConfigFromDB("contact_zalo"),
                            AppSettingModel.getConfigFromDB("contact_facebook"),
                            AppSettingModel.getConfigFromDB("contact_youtube"),
                            AppSettingModel.getConfigFromDB("contact_telegram_group"),
                            AppSettingModel.getConfigFromDB("contact_livechat"),
                            AppSettingModel.getConfigFromDB("telegram_bot_url"),
                            AppSettingModel.getConfigFromDB("banner").then((banner) => {
                                   if (!banner) return [];
                                   const parseBanner = banner.value.split("\n");
                                   if (!parseBanner.length) return [];
                                   return parseBanner.map((item) => ({
                                          image: item,
                                          link: "",
                                   }));
                            }),
                            AppSettingModel.getConfigFromDB("news").then((news) => {
                                   if (!news) return [];
                                   const parseNews = news.value.split("\n");
                                   if (!parseNews.length) return [];
                                   return parseNews;
                            }),
                     ]);

              const initConfig = {
                     CONTACT: {
                            PHONE: phone.value,
                            ZALO: zalo.value,
                            FACEBOOK: facebook.value,
                            YOUTUBE: youtube.value,
                            TELEGRAM_BOT: telegramBot.value,
                            TELEGRAM_GROUP: telegramGroup.value,
                            LIVECHAT: livechat.value,
                     },
                     BANNER: banner,
                     NEWS: news,
              };
              socket.red(SOCKET_RESP_DATA(SOCKET_EVENT.INIT_CONFIG, initConfig));
       },
       regEvent: (socket) => {},
       removeEvent: (socket) => {},
       leaveGame: (socket) => {
              // Xóc đĩa
              GAMES.XOCDIA.UTIL.removePlayerInAllRoom(GAMES.XOCDIA.ROOMS, socket);
              // Sicbo
              GAMES.SICBO.UTIL.removePlayerInAllRoom(GAMES.SICBO.ROOMS, socket);
       },
};
