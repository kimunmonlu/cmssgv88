require('module-alias/register');
const sequelize = require('@Databases/mysql');

async function updateProductCurrency() {
  console.log('🔄 Updating product_currency to VNDK...');
  
  try {
    // Add VNDK to the ENUM values for product_currency
    console.log('📝 Adding VNDK to ENUM...');
    await sequelize.query(`
      ALTER TABLE game_api_product_lists 
      MODIFY COLUMN product_currency ENUM('IDR','IDR2','VND','VND2','CNY','VNDK') NOT NULL;
    `);
    
    // Update all VND and VND2 to VNDK
    console.log('🔄 Updating VND and VND2 to VNDK...');
    const [results] = await sequelize.query(`
      UPDATE game_api_product_lists 
      SET product_currency = 'VNDK' 
      WHERE product_currency IN ('VND', 'VND2');
    `);
    
    console.log(`✅ Updated ${results.affectedRows} rows to VNDK`);
    console.log('🎉 Product currency update completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating product currency:', error);
    process.exit(1);
  }
}

updateProductCurrency();
