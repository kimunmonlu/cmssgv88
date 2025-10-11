'use strict';

const { GameApiConfigModel } = require('@Models/game_api/config/api_config.model');

module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      // Check if config already exists
      const existingConfig = await GameApiConfigModel.findOne({
        where: { api_name: 'API_1' }
      });

      if (!existingConfig) {
        // Create TCGaming API config
        await GameApiConfigModel.create({
          api_name: 'API_1',
          api_product: 'TCGaming',
          api_config: {
            operator_url: 'http://www.connect6play.com/doBusiness.do',
            merchant_code: 'gin66vndk',
            des_key: 'otFCEKhm',
            sign_key: 'uzED4doEoKPW1CrZ',
            currency: 'VNDK',
            language: 'VI',
            // Legacy GamingSoft config (backup)
            operator_code: 'gin66vndk', // Use merchant_code as operator_code for compatibility
            secret_key: 'uzED4doEoKPW1CrZ' // Use sign_key as secret_key for compatibility
          },
          description: 'TCGaming API Configuration',
          logo: null,
          is_mainternance: false
        });

        console.log('✅ Game API Config created successfully');
      } else {
        console.log('⚠️ Game API Config already exists');
      }
    } catch (error) {
      console.error('❌ Error creating Game API Config:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    try {
      await GameApiConfigModel.destroy({
        where: { api_name: 'API_1' }
      });
      console.log('✅ Game API Config deleted successfully');
    } catch (error) {
      console.error('❌ Error deleting Game API Config:', error);
      throw error;
    }
  }
};
