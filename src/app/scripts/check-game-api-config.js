require('module-alias/register');

// Load database connection
require('@Loaders/db.connection');

const { GameApiConfigModel } = require('@Models/game_api/config/api_config.model');

async function checkGameApiConfig() {
  try {
    console.log('🔄 Checking Game API Config...');

    const config = await GameApiConfigModel.findOne({
      where: { api_name: 'API_1' }
    });

    if (config) {
      console.log('✅ Found Game API Config:');
      console.log('API Name:', config.api_name);
      console.log('API Product:', config.api_product);
      console.log('API Config:', JSON.stringify(config.api_config, null, 2));
      console.log('Description:', config.description);
    } else {
      console.log('❌ Game API Config not found');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking Game API Config:', error);
    process.exit(1);
  }
}

checkGameApiConfig();
