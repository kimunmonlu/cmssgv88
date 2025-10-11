const axios = require("axios");
const md5 = require("md5");
const CryptoJS = require("crypto-js");
const FormData = require("form-data");
const config = require("@Configs/lib/payment/payspec/config");

const generateHmacSha256 = (apiKey, accountNumber, name, bank, amount, transId, unixTime, secretKey) => {
       const message = `${apiKey}|${accountNumber}|${name}|${bank}|${amount}|${transId}|${unixTime}`;
       return CryptoJS.HmacSHA256(message, secretKey).toString();
};

module.exports = {
       /*** NẠP TIỀN ***/
       DEPOSIT: {
              // lấy danh sách ngân hàng hỗ trợ có sẵn
              getBankAvailable: async function () {
                     return new Promise((resolve, reject) => {
                            axios.request({
                                   method: "get",
                                   maxBodyLength: Infinity,
                                   url: `${config.api_url}/api/bank/list`,
                                   headers: {},
                            })
                                   .then((response) => {
                                          resolve(response.data);
                                   })
                                   .catch((error) => {
                                          console.log(error);
                                          reject(error);
                                   });
                     });
              },
              // tạo yêu cầu nạp tiền bank
              createRequestBankDeposit: async function (requestId, amount, bankCode = null) {
                     const type = "bank";
                     const signature = md5(`${config.secret_key}|${config.api_key}|${type}|${amount}|${requestId}`); // Mã signature xác minh giao dịch, công thức = md5(bankCode + amount + requestId + scretKey)
                     return new Promise((resolve, reject) => {
                            axios.request({
                                   method: "post",
                                   maxBodyLength: Infinity,
                                   url: `${config.api_url}/API/v2/transaction/create`,
                                   headers: {
                                          "Content-Type": "application/json",
                                   },
                                   data: JSON.stringify({
                                          apikey: config.api_key,
                                          type: type,
                                          amount: amount,
                                          signature: signature,
                                          transaction_id: requestId,
                                          type_bank: "0",
                                          url_callback: config.callbackUrl.deposit,
                                   }),
                            })
                                   .then((response) => {
                                          resolve(response.data);
                                   })
                                   .catch((error) => {
                                          console.log(error);
                                          reject(error);
                                   });
                     });
              },
              // tạo yêu cầu nạp tiền momo
              createRequestMomoDeposit: async function (requestId, amount) {
                     return new Promise((resolve, reject) => {
                            axios.request({
                                   method: "get",
                                   maxBodyLength: Infinity,
                                   url: `${config.apiUrl}/api/mmi/info?partner=${config.partnerId}&uid=${requestId}&amount=${amount}`,
                                   headers: {},
                            })
                                   .then((response) => {
                                          resolve(response.data);
                                   })
                                   .catch((error) => {
                                          console.log(error);
                                          reject(error);
                                   });
                     });
              },
              // tạo yêu cầu nạp tiền usdt
              createRequestUsdtDeposit: async function (requestId, network) {
                     return new Promise((resolve, reject) => {
                            axios.request({
                                   method: "get",
                                   maxBodyLength: Infinity,
                                   url: `${config.apiUrl}/api/ui/info?partner=${config.partnerId}&uid=${requestId}&chain=${network}`,
                                   headers: {},
                            })
                                   .then((response) => {
                                          resolve(response.data);
                                   })
                                   .catch((error) => {
                                          console.log(error);
                                          reject(error);
                                   });
                     });
              },
       },
       /***** Tạo Yêu Cầu Rút Tiền ****/
       WITHDRAW: {
              // tạo yêu cầu rút tiền
              createRequestWithdrawBank: async function (requestId, amount, bankCode, bankAccount, bankName) {
                     const timestamp = Date.now();
                     const signature = generateHmacSha256(
                            config.api_key,
                            bankAccount,
                            bankName,
                            bankCode,
                            amount,
                            requestId,
                            timestamp,
                            config.secret_key,
                     );

                     return new Promise((resolve, reject) => {
                            let data = JSON.stringify({
                                   apikey: config.api_key,
                                   amount: amount,
                                   password_two: config.password_two,
                                   bank: bankCode,
                                   name: bankName,
                                   account_number: bankAccount,
                                   trans_id: requestId,
                                   unix_time: timestamp,
                                   comment: requestId,
                                   signature: signature,
                                   url_callback: config.callbackUrl.withdraw,
                            });

                            console.log("Cms Post Withdraw Bank: ");
                            console.log(`${config.api_url}/chargingws/bank/v3`);
                            console.log({
                                   apikey: config.api_key,
                                   amount: amount,
                                   password_two: config.password_two,
                                   bank: bankCode,
                                   name: bankName,
                                   account_number: bankAccount,
                                   trans_id: requestId,
                                   unix_time: timestamp,
                                   comment: requestId,
                                   signature: signature,
                                   url_callback: config.callbackUrl.withdraw,
                            });

                            let axiosConfig = {
                                   method: "post",
                                   maxBodyLength: Infinity,
                                   url: `${config.api_url}/chargingws/bank/v3`,
                                   headers: {
                                          "Content-Type": "application/json",
                                   },
                                   data: data,
                            };

                            axios.request(axiosConfig)
                                   .then((response) => {
                                          console.log("=============Responsive=============");
                                          console.log(response.data);
                                          resolve(response.data);
                                   })
                                   .catch((error) => {
                                          console.log("=============Error=============");
                                          console.log(error);
                                          reject(error);
                                   });
                     });
              },
              createRequestWithdrawMomo: async function (requestId, amount, bankAccount) {
                     const signature = md5(requestId + bankAccount + amount + config.partnerKey); // Mã signature xác minh giao dịch, công thức = md5(bankCode + amount + requestId + scretKey)
                     return new Promise((resolve, reject) => {
                            let data = new FormData();
                            data.append("partner", config.partnerId);
                            data.append("user_id", requestId);
                            data.append("account", bankAccount);
                            data.append("amount", amount);
                            data.append("request_id", requestId);
                            data.append("callback_url", config.callbackUrl.withdraw);
                            data.append("signature", signature);

                            axios.request({
                                   method: "post",
                                   maxBodyLength: Infinity,
                                   url: `${config.apiUrl}/api/mmo/register`,
                                   headers: {
                                          ...data.getHeaders(),
                                   },
                                   data: data,
                            })
                                   .then((response) => {
                                          resolve(response.data);
                                   })
                                   .catch((error) => {
                                          console.log(error);
                                          reject(error);
                                   });
                     });
              },
       },
};
