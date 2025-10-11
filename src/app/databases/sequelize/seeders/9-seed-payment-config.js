"use strict";

const tableName = "app_payment_configs";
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
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // bank auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.BANK,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // qrcode manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.QRCODE,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // qrcode auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.QRCODE,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // wallet manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.WALLET,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // wallet auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.WALLET,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // usdt manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.USDT,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                          exchange_rate: 25000,
                                   }),
                            },
                            // usdt auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.USDT,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                          exchange_rate: 25000,
                                   }),
                            },

                            /**** WITHDRAW ****/
                            // bank manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.BANK,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // bank auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.BANK,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // qrcode manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.QRCODE,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // qrcode auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.QRCODE,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // wallet manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.WALLET,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // wallet auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.WALLET,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                   }),
                            },
                            // usdt manual
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.USDT,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.MANUAL,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                          exchange_rate: 25000,
                                   }),
                            },
                            // usdt auto
                            {
                                   createdAt,
                                   updatedAt,
                                   gate_name: PAYMENT_CONSTANT.GATE_NAME_ENUM.USDT,
                                   gate_type: PAYMENT_CONSTANT.GATE_TYPE_ENUM.AUTO,
                                   transaction_type: PAYMENT_CONSTANT.TRANSACTION_TYPE_ENUM.WITHDRAW,
                                   status: PAYMENT_CONSTANT.GATE_STATUS_ENUM.ACTIVE,
                                   config: JSON.stringify({
                                          min: 100000,
                                          max: 10000000,
                                          fee: 0,
                                          exchange_rate: 25000,
                                   }),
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
