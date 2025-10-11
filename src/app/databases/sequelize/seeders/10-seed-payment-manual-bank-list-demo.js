"use strict";

const tableName = "app_payment_manual_bank_lists";
const PAYMENT_CONSTANT = require("../../../utils/contanst/payment");

let createdAt = new Date("2024-05-01T00:00:00.000Z");
let updatedAt = new Date("2024-06-01T00:00:00.000Z");

module.exports = {
       // inseft data
       async up(queryInterface, Sequelize) {
              return await queryInterface.bulkInsert(
                     tableName, // table name
                     [
                            /**** DEPOSIT ****/
                            // bank manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.BANK,
                                   bank_name: "Vietcombank",
                                   bank_code: "VCB",
                                   bank_logo: "https://via.placeholder.com/VCB",
                                   account_number: "1234567890",
                                   account_name: "DUY NGA DOC TON BANK",
                                   qr_code: "https://via.placeholder.com/VCBdndc",
                                   status: PAYMENT_CONSTANT.BANK_STATUS_ENUM.ACTIVE,
                            },
                            // qrcode manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.QRCODE,
                                   bank_name: "Vietcombank",
                                   bank_code: "VCB",
                                   bank_logo: "https://via.placeholder.com/VCB",
                                   account_number: "1234567890",
                                   account_name: "DUY NGA DOC TON QR",
                                   qr_code: "https://via.placeholder.com/VCBdndc",
                                   status: PAYMENT_CONSTANT.BANK_STATUS_ENUM.ACTIVE,
                            },
                            // wallet manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.WALLET,
                                   bank_name: "Momo",
                                   bank_code: "MOMO",
                                   bank_logo: "https://via.placeholder.com/MOMO",
                                   account_number: "1234567890m",
                                   account_name: "DUY NGA DOC TON MOMO",
                                   qr_code: "https://via.placeholder.com/MOMO",
                                   status: PAYMENT_CONSTANT.BANK_STATUS_ENUM.ACTIVE,
                            },
                            // usdt manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.USDT,
                                   bank_name: "TRC20",
                                   bank_code: "TRC20",
                                   bank_logo: "https://via.placeholder.com/TRC20",
                                   account_number: "1234567890usdt",
                                   account_name: "DUY NGA DOC TON USDT TRC20",
                                   qr_code: "https://via.placeholder.com/TRC20",
                                   status: PAYMENT_CONSTANT.BANK_STATUS_ENUM.ACTIVE,
                            },
                     ],
                     {
                            ignoreDuplicates: true
                     },
              );
       },
       // rollback when fail.
       async down(queryInterface, Sequelize) {
              return await queryInterface.bulkDelete(tableName, null, {});
       },
};
