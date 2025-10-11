#!/usr/bin/env node
/**
 * FINAL CLEANUP - Script cuối cùng để xóa về 100 users
 * Sử dụng Sequelize có sẵn, không cần cài thêm gì
 */

"use strict";

require("dotenv").config();
const Sequelize = require("sequelize");

const sequelize = new Sequelize(process.env.MYSQL_DATABASE, process.env.MYSQL_USERNAME, process.env.MYSQL_PASSWORD, {
    host: process.env.MYSQL_HOST,
    port: parseInt(process.env.MYSQL_PORT),
    dialect: "mysql",
    logging: false,
    timezone: "+07:00",
});

async function finalCleanup() {
    const args = process.argv.slice(2);
    const execute = args.includes('--execute');
    const confirmed = args.includes('--confirm=DELETE_NOW');
    
    console.log('🎯 FINAL CLEANUP - Xóa về 100 users');
    console.log('===================================');
    console.log(`Mode: ${execute ? 'EXECUTE' : 'DRY RUN'}`);
    console.log(`Confirmed: ${confirmed ? 'YES' : 'NO'}\n`);
    
    if (execute && !confirmed) {
        console.error('❌ Để thực thi: --execute --confirm=DELETE_NOW');
        process.exit(1);
    }
    
    try {
        await sequelize.authenticate();
        console.log('✅ Connected\n');
        
        // 1. Current count
        console.log('📊 Checking current users...');
        const [currentCount] = await sequelize.query("SELECT COUNT(*) as total FROM app_users WHERE deletedAt IS NULL");
        const total = currentCount[0].total;
        console.log(`Current: ${total.toLocaleString()} users\n`);
        
        // 2. Find TOP users to keep (simple approach)
        console.log('🔍 Finding TOP 100 users to keep...');
        
        // Step 1: Get admin/agency users
        const [adminUsers] = await sequelize.query(`
            SELECT id, username, account_type, balance, createdAt
            FROM app_users 
            WHERE deletedAt IS NULL 
              AND account_type IN ('agency', 'dealer')
            ORDER BY createdAt DESC
        `);
        
        // Step 2: Get users with balance
        const [balanceUsers] = await sequelize.query(`
            SELECT id, username, account_type, balance, createdAt
            FROM app_users 
            WHERE deletedAt IS NULL 
              AND balance > 0
            ORDER BY balance DESC
            LIMIT 50
        `);
        
        // Step 3: Get recent users to fill up to 100
        const existingIds = [...new Set([
            ...adminUsers.map(u => u.id),
            ...balanceUsers.map(u => u.id)
        ])];
        
        const remaining = Math.max(0, 100 - existingIds.length);
        let recentUsers = [];
        
        if (remaining > 0) {
            const excludeClause = existingIds.length > 0 ? `AND id NOT IN (${existingIds.join(',')})` : '';
            const [recent] = await sequelize.query(`
                SELECT id, username, account_type, balance, createdAt
                FROM app_users 
                WHERE deletedAt IS NULL ${excludeClause}
                ORDER BY createdAt DESC
                LIMIT ${remaining}
            `);
            recentUsers = recent;
        }
        
        // Combine all users to keep
        const keepUsers = [
            ...adminUsers,
            ...balanceUsers,
            ...recentUsers
        ];
        
        console.log(`Found ${keepUsers.length} users to keep\n`);
        
        // Show sample
        console.log('📋 Sample users to KEEP:');
        keepUsers.slice(0, 10).forEach((user, i) => {
            const type = user.account_type || 'customer';
            const balance = parseFloat(user.balance || 0);
            const created = new Date(user.createdAt).toLocaleDateString();
            console.log(`   ${i+1}. ID: ${user.id}, ${user.username}, ${type}, Balance: ${balance}, Created: ${created}`);
        });
        
        const keepIds = keepUsers.map(u => u.id);
        const toDelete = total - keepIds.length;
        
        console.log(`\n🎯 SUMMARY:`);
        console.log(`   - Current: ${total.toLocaleString()} users`);
        console.log(`   - Keep: ${keepIds.length} users`);
        console.log(`   - Delete: ${toDelete.toLocaleString()} users`);
        console.log(`   - Final: ${keepIds.length} users\n`);
        
        if (!execute) {
            console.log('🔍 DRY RUN - Nothing deleted');
            console.log('\n💡 To execute:');
            console.log('node final_cleanup.js --execute --confirm=DELETE_NOW');
            return;
        }
        
        // 3. EXECUTE
        console.log('⚠️  STARTING MASS DELETE...');
        console.log('Please wait, this may take a few minutes...\n');
        
        const startTime = Date.now();
        
        // Use raw SQL for speed
        const deleteQuery = `
            UPDATE app_users 
            SET deletedAt = NOW() 
            WHERE deletedAt IS NULL 
              AND id NOT IN (${keepIds.join(',')})
        `;
        
        console.log('🚀 Executing delete...');
        const [result] = await sequelize.query(deleteQuery);
        
        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        console.log(`✅ Delete completed in ${duration} seconds`);
        
        // 4. Verify
        console.log('\n🔍 Verifying results...');
        const [finalCount] = await sequelize.query("SELECT COUNT(*) as total FROM app_users WHERE deletedAt IS NULL");
        const finalRemaining = finalCount[0].total;
        
        console.log('\n🎉 CLEANUP COMPLETED!');
        console.log(`📊 Results:`);
        console.log(`   - Before: ${total.toLocaleString()} users`);
        console.log(`   - After: ${finalRemaining} users`);
        console.log(`   - Deleted: ${(total - finalRemaining).toLocaleString()} users`);
        console.log(`   - Success: ${finalRemaining <= 100 ? 'YES' : 'PARTIAL'}`);
        
        if (finalRemaining > 100) {
            console.log('\n💡 Still more than 100 users. You can run again if needed.');
        }
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        await sequelize.close();
    }
}

if (require.main === module) {
    finalCleanup();
}
