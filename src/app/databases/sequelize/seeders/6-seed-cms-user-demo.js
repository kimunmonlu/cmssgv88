"use strict";

const PwdValidate = require("../../../utils/string/password");
const { randomString } = require("../../../utils/string/random");
const tableName = "cms_users";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
       async up(queryInterface, Sequelize) {
              return await queryInterface.bulkInsert(
                     tableName, // table name
                     [
                            {
                                   account_type: "super_admin",
                                   name: "Administrator",
                                   username: "kunkeypr",
                                   email: "admin@example.com",
                                   phone: "+8483611678",
                                   password: PwdValidate.generatePassword("123123123Aa"),
                                   role: 1,
                                   balance: 210000,
                                   status: "active",
                                   security_token: randomString(10),
                                   createdAt: new Date(),
                                   updatedAt: new Date(),
                            },
                     ],
                     {
                            ignoreDuplicates: true
                     },
              );
       },

       async down(queryInterface, Sequelize) {
              return await queryInterface.bulkDelete(tableName, null, {});
       },
};
