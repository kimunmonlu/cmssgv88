require('module-alias/register');
const sequelize = require('@Databases/mysql');

async function updateProductType() {
  console.log('🔄 Updating product_type from 1022 to 112...');
  
  try {
    // Update games from product_type 1022 to 112
    const [results] = await sequelize.query(`
      UPDATE game_api_game_lists 
      SET product_type = '112' 
      WHERE product_type = '1022';
    `);
    
    console.log(`✅ Updated ${results.affectedRows} games from 1022 to 112`);
    console.log('🎉 Product type update completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating product type:', error);
    process.exit(1);
  }
}

updateProductType();
