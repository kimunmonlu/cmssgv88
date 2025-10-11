"use strict";

const { faker } = require("@faker-js/faker");
// const PwdValidate = require("../../../utils/string/password");
// const { randomString } = require("../../../utils/string/random");
function generateRandomBalance(min = 0, max = 10000000, decimals = 2) {
       const balance = faker.number.float({ min, max, multipleOf: 1 });
       return parseFloat(balance.toFixed(decimals));
}

const tableName = "dealer_users";

function createRandomUser() {
       return {
              name: faker.person.firstName() + " " + faker.person.lastName(),
              balance: generateRandomBalance(),
              status: "active",
              createdAt: new Date("2024-05-01T00:00:00.000Z"),
              updatedAt: new Date("2024-06-01T00:00:00.000Z"),
       };
}

module.exports = {
       // inseft data
       async up(queryInterface, Sequelize) {
              await queryInterface.bulkInsert(
                     tableName, // table name
                     [
                            {
                                   name: "Dealer Mặc Định",
                                   balance: 0,
                                   status: "active",
                                   createdAt: new Date("2024-05-01T00:00:00.000Z"),
                                   updatedAt: new Date("2024-06-01T00:00:00.000Z"),
                            },
                     ],
                     {
                            ignoreDuplicates: true
                     },
              );

              const dataFaker = faker.helpers.multiple(createRandomUser, {
                     count: 19,
              });
              console.log("Waiting inseft dealer user" + dataFaker.length + " records...");

              return await queryInterface.bulkInsert(
                     tableName, // table name
                     dataFaker,
                     {
                            ignoreDuplicates: true
                     },
                     { ignoreDuplicates: true },
              );
       },
       // rollback when fail.
       async down(queryInterface, Sequelize) {
              return await queryInterface.bulkDelete(tableName, null, {});
       },
};
