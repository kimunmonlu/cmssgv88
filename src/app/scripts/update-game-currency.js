require('module-alias/register');
const sequelize = require('@Databases/mysql');

async function updateGameCurrency() {
  console.log('🔄 Updating game_currency to VNDK...');
  
  try {
    // Add VNDK to the ENUM values for game_currency
    console.log('📝 Adding VNDK to game_currency ENUM...');
    await sequelize.query(`
      ALTER TABLE game_api_game_lists 
      MODIFY COLUMN game_currency ENUM('IDR','IDR2','VND','VND2','CNY','VNDK') NOT NULL;
    `);
    
    // Update all VND and VND2 to VNDK
    console.log('🔄 Updating VND and VND2 to VNDK in game_currency...');
    const [results] = await sequelize.query(`
      UPDATE game_api_game_lists 
      SET game_currency = 'VNDK' 
      WHERE game_currency IN ('VND', 'VND2');
    `);
    
    console.log(`✅ Updated ${results.affectedRows} rows to VNDK`);
    console.log('🎉 Game currency update completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating game currency:', error);
    process.exit(1);
  }
}

updateGameCurrency();
