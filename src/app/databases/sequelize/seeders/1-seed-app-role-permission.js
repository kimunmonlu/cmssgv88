"use strict";

/** @type {import('sequelize-cli').Migration} */

const AppUserPerms = require("../../../configs/perms/user.json");

const tableName = "app_role_permissions";

module.exports = {
       // inseft data
       async up(queryInterface, Sequelize) {
              return await queryInterface.bulkInsert(
                     tableName, // table name
                     [
                            {
                                   id: 1,
                                   permission_name: "Full Access",
                                   permissions_allow: JSON.stringify(AppUserPerms),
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
