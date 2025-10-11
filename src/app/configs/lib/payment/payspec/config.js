const env = require("@Env");

module.exports = {
       api_url: "https://payspec.club",
       api_key: "4b795946ace1650270e280d8078de380",
       secret_key: "fb770f74d927ce9476723cb457dc0af48efa993b11b633f86b9f3f124c1b7bb2",
       password_two: "Qdz592001@@",
       callbackUrl: {
              deposit: `${env.SERVER_URL}/entry/payment-webhook/payspec/deposit`,
              withdraw: `${env.SERVER_URL}/entry/payment-webhook/payspec/withdraw`,
       },
};
