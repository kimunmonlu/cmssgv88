"use strict";

const { faker } = require("@faker-js/faker");
// const PwdValidate = require("../../../utils/string/password");
// const { randomString } = require("../../../utils/string/random");
const tableName = "app_users";

function createRandomUser() {
       return {
              is_bot: true,
              account_type: "customer",
              name: faker.person.firstName() + " " + faker.person.lastName(),
              username: faker.internet.userName(),
              email: faker.internet.email(),
              phone: "+84" + faker.string.uuid(),
              password: faker.internet.password(),
              role: 1,
              balance: 100000,
              status: "active",
              verify: true,
              security_token: faker.string.uuid(),
              createdAt: new Date("2024-05-01T00:00:00.000Z"),
              updatedAt: new Date("2024-06-01T00:00:00.000Z"),
       };
}

module.exports = {
       // inseft data
       async up(queryInterface, Sequelize) {
              const dataFaker = faker.helpers.multiple(createRandomUser, {
                     count: 500,
              });
              console.log("Waiting inseft " + dataFaker.length + " records...");

              return await queryInterface.bulkInsert(
                     tableName, // table name
                     dataFaker,
                     {
                            // options for bulkInsert
                     },
                     { ignoreDuplicates: true },
              );
       },
       // rollback when fail.
       async down(queryInterface, Sequelize) {
              return await queryInterface.bulkDelete(tableName, null, {});
       },
};
