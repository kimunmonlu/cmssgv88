"use strict";

/** @type {import('sequelize-cli').Migration} */

const CmsUserPerms = require("../../../configs/perms/cms.js");
const tableName = "cms_role_permissions";

module.exports = {
       // inseft data
       async up(queryInterface, Sequelize) {
              return await queryInterface.bulkInsert(
                     tableName, // table name
                     [
                            {
                                   id: 1,
                                   permission_name: "Full Access",
                                   permissions_allow: JSON.stringify(CmsUserPerms),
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
