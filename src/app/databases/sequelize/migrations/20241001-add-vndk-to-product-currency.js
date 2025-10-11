'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add VNDK to the ENUM values for product_currency
    await queryInterface.sequelize.query(`
      ALTER TABLE game_api_product_lists 
      MODIFY COLUMN product_currency ENUM('IDR','IDR2','VND','VND2','CNY','VNDK') NOT NULL;
    `);
    
    // Update all VND and VND2 to VNDK
    await queryInterface.sequelize.query(`
      UPDATE game_api_product_lists 
      SET product_currency = 'VNDK' 
      WHERE product_currency IN ('VND', 'VND2');
    `);
  },

  down: async (queryInterface, Sequelize) => {
    // Revert VNDK back to VND
    await queryInterface.sequelize.query(`
      UPDATE game_api_product_lists 
      SET product_currency = 'VND' 
      WHERE product_currency = 'VNDK';
    `);
    
    // Remove VNDK from ENUM
    await queryInterface.sequelize.query(`
      ALTER TABLE game_api_product_lists 
      MODIFY COLUMN product_currency ENUM('IDR','IDR2','VND','VND2','CNY') NOT NULL;
    `);
  }
};
