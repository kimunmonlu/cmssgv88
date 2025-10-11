const env = require("@Env");

module.exports = {
       apiUrl: "http://144.126.242.45",
       partnerId: "KANE",
       partnerKey: "d6514ed35ac7e8e3ab4e0d52ed4cbea2",
       callbackUrl: {
              deposit: `${env.SERVER_URL}/entry/payment/sieuthibanca/deposit`,
              withdraw: `${env.SERVER_URL}/entry/payment/sieuthibanca/withdraw`,
       },
};
