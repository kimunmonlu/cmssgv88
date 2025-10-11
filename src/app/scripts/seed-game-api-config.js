require('module-alias/register');

// Load database connection
require('@Loaders/db.connection');

const { GameApiConfigModel } = require('@Models/game_api/config/api_config.model');

async function seedGameApiConfig() {
  try {
    console.log('🔄 Starting Game API Config seeding...');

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
      console.log('⚠️ Game API Config already exists, updating...');
      
      // Update existing config
      await existingConfig.update({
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
        is_mainternance: false
      });

      console.log('✅ Game API Config updated successfully');
    }

    console.log('🎉 Game API Config seeding completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding Game API Config:', error);
    process.exit(1);
  }
}

seedGameApiConfig();
