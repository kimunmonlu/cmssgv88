"use strict";

const PwdValidate = require("../../../utils/string/password");
const { randomString } = require("../../../utils/string/random");
const tableName = "agent_users";

module.exports = {
       // inseft data
       async up(queryInterface, Sequelize) {
              return await queryInterface.bulkInsert(
                     tableName, // table name
                     [
                            {
                                   account_type: "customer",
                                   name: "agent_name_demo",
                                   username: "agent_username_demo",
                                   email: "agent_email_demo",
                                   phone: "+8483611678",
                                   password: PwdValidate.generatePassword("123123123Aa"),
                                   referral_code: "agent_demo",
                                   balance: 0,
                                   status: "active",
                                   verify: true,
                                   security_token: randomString(10),
                                   createdAt: new Date("2024-05-01T00:00:00.000Z"),
                                   updatedAt: new Date("2024-06-01T00:00:00.000Z"),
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
