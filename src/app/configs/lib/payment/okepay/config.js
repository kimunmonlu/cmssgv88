const env = require("@Env");

module.exports = {
       "entryPoint": "https://banhdauxanh.online",
       "apikey": "GGsbZwZB1uh0SHSycHwwx-nKLmO-zR",
       "scretkey": "ZYh9mgYuZTqrgV1aU-bQtGwkC-a-Yo",
       "accessToken": "$2y$12$8wGVqJktOkfb.O8TgLPxwudJbRuDlwXdaYsWAY5.sU73OPMDrhjuq",
       "returnUrl": `${env.SERVER_URL}/entry/payment-webhook/success`,
       "cancelUrl": `${env.SERVER_URL}/entry/payment-webhook/cancel`,
       "webhookUrl": `${env.SERVER_URL}/entry/payment-webhook/payos`
};
