/*
 * Module Payment Mopay
 * DESCRIPTION: tương tác với các api payment của Mopay
 * DOCUMENT: Mopay/doc/
 * AUTHOR: Kunkeyr - Vu Duy Luc
 * GITHUB: https://github.com/kunkey
 */

const axios = require('axios');
const qs = require("qs");
const md5 = require('md5');
const config = require('@Configs/lib/payment/okepay/config');

const ENUM_MESSAGE = {
    SUCCESS_001: "success",
    ERROR_001: "there is a problem with the connection network's third-party system",
    ERROR_002: "The system is maintenance",
    ERROR_003: "third party data cannot be obtained",
    ERROR_004: "this bank not supports"
}

const objectToQueryString = (obj) => {
    return Object.entries(obj).reduce((acc, [key, val]) => {
        if (Array.isArray(val)) {
            val.forEach(e => acc += (acc ? "&" : "") + key + "=" + e);
        } else {
            acc += (acc ? "&" : "") + key + "=" + val;
        }
        return acc;
    }, "");
}

// tạo yêu cầu nạp bank/momo
const createRequest = async (transId, amount) => {
    try {

        // {
        //     "amount": 100000,
        //         "description": "Thanh toán test",
        //             "returnUrl": "https://example.com/success",
        //                 "cancelUrl": "https://example.com/cancel"
        // }

        let queryString = {};
        queryString.amount = Number(amount);
        queryString.description = "Thanh toán test";
        queryString.returnUrl = config.returnUrl + "?transId=" + transId;
        queryString.cancelUrl = config.cancelUrl + "?transId=" + transId;
        //if (callback) queryString.callback = config.callback_url;

        const createReq = await axios({
            method: 'post',
            url: `${config.entryPoint}/api/payment/create`,
            data: JSON.stringify(queryString),
            headers: {
                'accept': 'application/json',
                'Authorization': `Bearer ${config.accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        if (!createReq) return {
            status: false,
            msg: ENUM_MESSAGE.ERROR_003
        };

        const resp = createReq.data;

        if (!resp?.orderCode) {
            return {
                status: false,
                msg: resp?.message
            }
        } else {
            return {
                status: true,
                msg: ENUM_MESSAGE.SUCCESS_001,
                data: resp
            }
        }
    } catch (e) {
        console.log(e);
        return {
            status: false,
            msg: e.message
        };
    }
}

const getOrderStatus = async (orderCode) => {
    try {
        const createReq = await axios({
            method: 'get',
            url: `${config.entryPoint}/api/payment/status/${orderCode}`,
            headers: {
                'accept': 'application/json',
                'Authorization': `Bearer ${config.accessToken}`
            }
        });

        if (!createReq) return {
            status: false,
            msg: ENUM_MESSAGE.ERROR_003
        };

        const resp = createReq.data;

        if (!resp?.orderCode) {
            return {
                status: false,
                msg: resp?.message
            }
        } else {
            return {
                status: true,
                msg: ENUM_MESSAGE.SUCCESS_001,
                data: resp
            }
        }
    }
    catch (e) {
        console.log(e);
        return {
            status: false,
            msg: e.message
        };
    }
}
// tạo yêu cầu rút bank
const createRequestWithdrawBank = async (transId, bank_code, bank_account, bank_accountName, amount, msg) => {
    try {
        if (!await checkExistBankCode(bank_code)) return {
            status: false,
            msg: ENUM_MESSAGE.ERROR_004
        };

        let queryString = {};
        queryString.apiKey = config.apikey;
        queryString.bank_code = bank_code;
        queryString.bank_account = bank_account;
        queryString.bank_accountName = bank_accountName;
        queryString.amount = Number(amount);
        queryString.requestId = transId;
        queryString.signature = md5(`${queryString.bank_account}${queryString.amount}${queryString.requestId}${config.loginPw}`);
        queryString.msg = msg;

        const createReq = await axios({
            method: 'get',
            url: `${config.entryPoint}/api/Bank/ChargeOut?${objectToQueryString(queryString)}`,
            headers: {
                'accept': 'application/json'
            }
        });

        if (!createReq) return {
            status: false,
            msg: ENUM_MESSAGE.ERROR_003
        };

        const resp = createReq.data;

        if (resp.stt !== 1) {
            return {
                status: false,
                msg: resp.msg
            }
        } else {
            return {
                status: true,
                msg: ENUM_MESSAGE.SUCCESS_001,
                data: resp.data
            }
        }
    } catch (e) {
        console.log(e);
        return {
            status: false,
            msg: e.message
        };
    }
}

// tạo yêu cầu rút momo
const createRequestWithdrawMomo = async (transId, account, account_name, amount, msg) => {
    try {
        let queryString = {};
        queryString.apiKey = config.apikey;
        queryString.account = account;
        queryString.account_name = account_name;
        queryString.amount = Number(amount);
        queryString.requestId = transId;
        queryString.signature = md5(`${queryString.account}${queryString.amount}${queryString.requestId}${config.loginPw}`);
        queryString.msg = msg;

        const createReq = await axios({
            method: 'get',
            url: `${config.entryPoint}/api/MM/ChargeOut?${objectToQueryString(queryString)}`,
            headers: {
                'accept': 'application/json'
            }
        });
        if (!createReq) return {
            status: false,
            msg: ENUM_MESSAGE.ERROR_003
        };

        const resp = createReq.data;
        if (resp.stt !== 1) {
            return {
                status: false,
                msg: resp.msg
            }
        } else {
            return {
                status: true,
                msg: ENUM_MESSAGE.SUCCESS_001,
                data: resp.data
            }
        }
    } catch (e) {
        console.log(e);
        return {
            status: false,
            msg: e.message
        };
    }
}

// Đăng ký webhook URL với PayOS theo tài liệu chính thức
const registerWebhook = async (webhookUrl) => {
    try {
        console.log("Registering PayOS webhook:", webhookUrl);
        
        const registerReq = await axios({
            method: 'post',
            url: `${config.entryPoint}/api/payment/webhook`,
            data: JSON.stringify({
                webhookUrl: webhookUrl
            }),
            headers: {
                'accept': 'application/json',
                'Authorization': `Bearer ${config.accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!registerReq) return {
            status: false,
            msg: ENUM_MESSAGE.ERROR_003
        };

        const resp = registerReq.data;
        console.log("PayOS webhook registration response:", resp);

        if (resp?.success !== true) {
            return {
                status: false,
                msg: resp?.message || "Failed to register webhook"
            }
        } else {
            return {
                status: true,
                msg: ENUM_MESSAGE.SUCCESS_001,
                data: resp
            }
        }
    } catch (e) {
        console.log("Register webhook error:", e);
        return {
            status: false,
            msg: e.message
        };
    }
}

module.exports = {
    createRequest,
    getOrderStatus,
    createRequestWithdrawBank,
    createRequestWithdrawMomo,
    registerWebhook
}
