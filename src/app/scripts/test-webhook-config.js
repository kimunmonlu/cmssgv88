require('module-alias/register');

// Load database connection
require('@Loaders/db.connection');

const { GameApiConfigModel } = require('@Models/game_api/config/api_config.model');

async function testWebhookConfig() {
  try {
    console.log('🔄 Testing webhook config lookup...');

    // Test with different operator_codes
    const testCodes = ['gin66vndk', 'R101', 'API_1'];

    for (const operatorCode of testCodes) {
      console.log(`\n🧪 Testing operator_code: ${operatorCode}`);
      
      // Simulate the webhook lookup without REDIS
      const api = await GameApiConfigModel.findAll({});
      let foundConfig = null;
      
      for (const apiConfig of api) {
        if (Object.keys(apiConfig.api_config).includes("operator_code")) {
          if (apiConfig.api_config.operator_code == operatorCode) {
            foundConfig = apiConfig.api_config;
            break;
          }
        }
      }
      
      if (foundConfig) {
        console.log('✅ Found config:', JSON.stringify(foundConfig, null, 2));
      } else {
        console.log('❌ No config found');
      }
    }

    // Test all available configs
    console.log('\n📋 All available configs:');
    const allConfigs = await GameApiConfigModel.findAll({});
    for (const config of allConfigs) {
      console.log(`API Name: ${config.api_name}`);
      console.log(`API Config:`, JSON.stringify(config.api_config, null, 2));
      console.log('---');
    }

    console.log('✅ Test completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error testing webhook config:', error);
    process.exit(1);
  }
}

testWebhookConfig();
