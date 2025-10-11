const ActionLocker = require("@Utils/actionLocker");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
const { GameApiConfigModel } = require("@Models/game_api/config/api_config.model");
const { GameApiProductListModel } = require("@Models/game_api/config/product_config.model");
const GsApiService = require("@Libs/gamingsoft");
const RESP_DATA = require("@Utils/response");
const CODE_ENUM = require("@Utils/contanst/code");
const TEXT_ENUM = require("@Utils/contanst/text");
const UTIL = require("@Utils/helper");

module.exports = {
    // Wallet Transfer - tương tự backend-tcg
    WalletTransfer: async (user, data) => {
        try {
            const { amount, type, transferType } = data;
            
            // Validate input
            if (!amount || !type || !transferType) {
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                    "Thiếu tham số bắt buộc!"
                );
            }
            
            const amountNum = Number(amount);
            const transferTypeNum = Number(transferType);
            
            if (amountNum <= 0) {
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                    "Số tiền không hợp lệ!"
                );
            }
            
            // Kiểm tra product type
            const product = await GameApiProductListModel.findOne({
                where: { product_type: type }
            });
            
            if (!product) {
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_PAGE.NOT_FOUND,
                    "Loại game không tồn tại!"
                );
            }
            
            // Lấy API config
            const apiConfig = await GameApiConfigModel.findOne({
                where: { api_name: product.product_api }
            });
            
            if (!apiConfig) {
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_PAGE.NOT_FOUND,
                    "Cấu hình API không tồn tại!"
                );
            }
            
            // Lock action để tránh spam
            const lockAction = {
                key: `app:user:wallet_transfer:${user.id}:${type}`,
                time: 3000
            };
            
            const actionHandle = await ActionLocker.lockAndRun(
                lockAction.key,
                async () => {
                    // Tạo GsService instance
                    const GsService = new GsApiService(apiConfig.api_config);
                    
                    // Map product_type cho TCGaming API (mapping đầy đủ tất cả)
                    const tcgProductMapping = {
                        // TCG Gaming
                        '1002': '2',   // TCG LOTTO
                        '1004': '4',   // AG AsiaGaming
                        '1006': '6',   // MGS MicroGaming
                        '1007': '7',   // MGS MicroGaming
                        '1009': '9',   // MGS MicroGaming
                        '1012': '12',  // MGS MicroGaming
                        
                        // Casino Games
                        '1020': '118', // WM CASINO
                        '1022': '112', // SEX SEXY AWC
                        '1046': '47',  // BTI Sports
                        '1052': '52',  // BTI Sports
                        '1064': '64',  // BTI Sports
                        '1065': '65',  // BTI Sports
                        '1079': '79',  // BB BBIN
                        '1085': '55',  // JDB JustDoTheBest
                        '1091': '140', // SA Gaming
                        '1097': '97',  // SA Gaming
                        '1102': '102', // SA Gaming
                        
                        // Other Games
                        '1138': '138', // RSG RSG 皇家电子
                        '1149': '149', // RSG RSG 皇家电子
                        '1172': '172', // EG4 Evolution
                        '1184': '184', // BTG Big Time Gaming
                        '1185': '185', // NLC No Limit City
                        '1203': '203', // AUX AVATAR UX
                        '1240': '240', // Other
                        '1241': '241', // Other
                        
                        // Additional mappings based on backend-tcg
                        '1016': '16',  // Additional
                        '1027': '27',  // DG Casino
                        '1039': '39',  // PP Pragmatic Play
                        '1043': '43',  // Additional
                        '1054': '54',  // SBO SBOBET
                        '1055': '55',  // JDB JustDoTheBest
                        '1076': '76',  // Additional
                        '1098': '98',  // PG Pocket Games Soft
                        '1118': '118', // WM WM CASINO
                        '1140': '140', // JL JILI 吉利
                        '1141': '141', // Additional
                        '1147': '147', // Additional
                        '1157': '157', // Additional
                        '1162': '162', // Additional
                        '1173': '173', // PS PLAYSTAR
                        '1174': '174', // SB Saba Sports
                        '1193': '193', // SPB Spribe
                        '1202': '202', // WS168 WS168 Cockfight
                        '1420': '420'  // TCG_VNLOTT
                    };
                    
                    const tcgProductType = tcgProductMapping[product.product_type] || product.product_type;
                    
                    console.log(`🔄 Transfer ${transferType === 1 ? 'TO' : 'FROM'} Game: ${product.product_code} (${product.product_type} -> ${tcgProductType})`);
                    console.log(`💰 Amount: ${UTIL.numberWithCommas(amount)} (${amount})`);
                    console.log(`👤 User: ${user.username} (${user.uid})`);
                    
                    // Tạo reference number
                    const referenceNo = UTIL.randomInteger(100000000000, 999999999999);
                    console.log(`🔢 Reference No: ${referenceNo}`);
                    
                    let transferResult;
                    let beforeBalance = user.balance;
                    let afterBalance = user.balance;
                    let transactionType;
                    let actionType;
                    let note;
                    
                    if (transferTypeNum === 1) {
                        // Chuyển từ ví chính vào game - tương tự backendauto
                        if (user.balance < amountNum) {
                            return RESP_DATA.ERROR(
                                CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                "Số dư của bạn không đủ!"
                            );
                        }
                        
                        // Amount rounding logic như backendauto
                        const amountOk = UTIL.roundDownToThousand(amountNum); // số tiền làm tròn xuống là bội của 1000
                        const amountCancel = amountNum - amountOk; // số tiền trả lại khách
                        
                        // Chuyển đổi amount theo tỷ lệ (chia 1000 như backendauto)
                        const amountTransfer = amountOk / 1000;
                        
                        console.log(`📤 Calling TCGaming API: userTransfer TO game`);
                        console.log(`📤 API Params: username=${user.username}, product_type=${tcgProductType}, fund_type=1, amount=${amountTransfer}, reference_no=${referenceNo}`);
                        console.log(`📤 Amount Details: original=${amountNum}, rounded=${amountOk}, transfer=${amountTransfer}, refund=${amountCancel}`);
                        
                        transferResult = await GsService.userTransfer(
                            user.username,
                            tcgProductType,
                            1, // fund_type: 1 = transfer to game
                            amountTransfer,
                            referenceNo
                        );
                        
                        console.log(`📤 TCGaming API Response:`, JSON.stringify(transferResult, null, 2));
                        
                        if (transferResult && transferResult.status === 0) {
                            console.log(`✅ Transfer TO game SUCCESS: ${product.product_code}`);
                            console.log(`💰 Balance Update: ${beforeBalance} -> ${beforeBalance - amountOk}`);
                            
                            user.balance -= amountOk;
                            await user.save();
                            afterBalance = user.balance;
                            transactionType = AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_TRANSFER_TO;
                            actionType = AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS;
                            note = `Nạp ${UTIL.numberWithCommas(amountTransfer)} điểm vào ${product.product_code} - trừ ${UTIL.numberWithCommas(amountOk)}`;
                            
                            console.log(`💾 User balance saved: ${afterBalance}`);
                        } else {
                            console.log(`❌ Transfer TO game FAILED: ${product.product_code}`);
                            console.log(`❌ Error Response:`, transferResult);
                            
                            return RESP_DATA.ERROR(
                                CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                "Chuyển tiền vào game thất bại!"
                            );
                        }
                    } else if (transferTypeNum === 2) {
                        // Chuyển từ game về ví chính - tương tự backendauto
                        const amountUpdate = Math.floor(amountNum * 1000);
                        
                        console.log(`📥 Calling TCGaming API: userTransfer FROM game`);
                        console.log(`📥 API Params: username=${user.username}, product_type=${tcgProductType}, fund_type=2, amount=${amountNum}, reference_no=${referenceNo}`);
                        console.log(`📥 Amount Details: game_amount=${amountNum}, wallet_amount=${amountUpdate}`);
                        
                        transferResult = await GsService.userTransfer(
                            user.username,
                            tcgProductType,
                            2, // fund_type: 2 = transfer from game
                            amountNum,
                            referenceNo
                        );
                        
                        console.log(`📥 TCGaming API Response:`, JSON.stringify(transferResult, null, 2));
                        
                        if (transferResult && transferResult.status === 0) {
                            console.log(`✅ Transfer FROM game SUCCESS: ${product.product_code}`);
                            console.log(`💰 Balance Update: ${beforeBalance} -> ${beforeBalance + amountUpdate}`);
                            
                            user.balance += amountUpdate;
                            await user.save();
                            afterBalance = user.balance;
                            transactionType = AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_TRANSFER_FROM;
                            actionType = AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS;
                            note = `Rút ${UTIL.numberWithCommas(amountNum)} điểm từ ${product.product_code} - cộng ${UTIL.numberWithCommas(amountUpdate)}`;
                            
                            console.log(`💾 User balance saved: ${afterBalance}`);
                        } else {
                            console.log(`❌ Transfer FROM game FAILED: ${product.product_code}`);
                            console.log(`❌ Error Response:`, transferResult);
                            
                            return RESP_DATA.ERROR(
                                CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                "Chuyển tiền từ game thất bại!"
                            );
                        }
                    } else {
                        return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                            "Loại chuyển quỹ không hợp lệ!"
                        );
                    }
                    
                    console.log(`🎯 Final Transfer Result:`, {
                        success: transferResult && transferResult.status === 0,
                        status: transferResult?.status,
                        message: transferResult?.message,
                        product_code: product.product_code,
                        amount: amountNum,
                        transfer_type: transferTypeNum
                    });
                    
                    if (transferResult && transferResult.status === 0) {
                        // Lưu balance fluctuation
                        console.log(`💾 Saving balance fluctuation:`, {
                            user: user.username,
                            action_type: actionType,
                            transaction_type: transactionType,
                            amount: Math.abs(amountNum),
                            before_balance: beforeBalance,
                            after_balance: afterBalance,
                            note: note
                        });
                        
                        await AppUserBalanceFluctModel.createBalaceFluct(
                            null, // admin_uid
                            null, // admin_username
                            user.id, // uid
                            user.username, // username
                            actionType, // action_type
                            transactionType, // type
                            AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                            type, // game_type
                            null, // room_code
                            null, // session
                            Math.abs(amountNum), // amount
                            beforeBalance, // before_balance
                            afterBalance, // after_balance
                            note // note
                        );
                        
                        console.log(`✅ Balance fluctuation saved successfully`);
                        
                        const message = transferTypeNum === 1 ? "Chuyển quỹ thành công!" : "Rút quỹ thành công!";
                        
                        console.log(`🎉 Transfer completed successfully:`, {
                            user: user.username,
                            product: product.product_code,
                            amount: amountNum,
                            new_balance: afterBalance,
                            message: message
                        });
                        
                        return RESP_DATA.SUCCESS({
                            status: true,
                            user: {
                                id: user.id,
                                username: user.username,
                                balance: afterBalance
                            },
                            msg: message,
                            code: 200
                        });
                    } else {
                        const errorMessage = transferResult?.error_desc || "Lỗi không xác định";
                        
                        console.log(`❌ Transfer failed:`, {
                            user: user.username,
                            product: product.product_code,
                            amount: amountNum,
                            transfer_type: transferTypeNum,
                            error: errorMessage,
                            response: transferResult
                        });
                        
                        return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_SERVER.WRONG,
                            errorMessage
                        );
                    }
                },
                lockAction.time,
                false
            );
            
            if (!actionHandle) {
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_SERVER.WRONG,
                    "Bạn thao tác quá nhanh!"
                );
            }
            
            return actionHandle;
            
        } catch (error) {
            console.log(`💥 WalletTransfer error:`, {
                user: user.username,
                product_type: type,
                amount: amount,
                transfer_type: transferType,
                error: error.message,
                stack: error.stack
            });
            
            return RESP_DATA.ERROR(
                CODE_ENUM.ERROR_SERVER.WRONG,
                TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
            );
        }
    },
    
    // Return All Points to Provider - tương tự backendauto
    ReturnAllPointsToProvider: async (user) => {
        try {
            console.log(`🔄 ReturnAllPointsToProvider started for user: ${user.username} (${user.uid})`);
            
            // Lấy tất cả product types
            const products = await GameApiProductListModel.findAll({
                where: { status: 1 }
            });
            
            console.log(`📋 Found ${products.length} active products to check`);
            
            let totalPoint = 0;
            const transferPromises = [];
            
            for (const product of products) {
                console.log(`🔍 Processing product: ${product.product_code} (${product.product_type})`);
                
                const apiConfig = await GameApiConfigModel.findOne({
                    where: { api_name: product.product_api }
                });
                
                if (!apiConfig) {
                    console.log(`⚠️ No API config found for product: ${product.product_code}`);
                    continue;
                }
                
                const GsService = new GsApiService(apiConfig.api_config);
                
                // Map product_type cho TCGaming API (mapping đầy đủ tất cả)
                const tcgProductMapping = {
                    // TCG Gaming
                    '1002': '2',   // TCG LOTTO
                    '1004': '4',   // AG AsiaGaming
                    '1006': '6',   // MGS MicroGaming
                    '1007': '7',   // MGS MicroGaming
                    '1009': '9',   // MGS MicroGaming
                    '1012': '12',  // MGS MicroGaming
                    
                    // Casino Games
                    '1020': '118', // WM CASINO
                    '1022': '112', // SEX SEXY AWC
                    '1046': '47',  // BTI Sports
                    '1052': '52',  // BTI Sports
                    '1064': '64',  // BTI Sports
                    '1065': '65',  // BTI Sports
                    '1079': '79',  // BB BBIN
                    '1085': '55',  // JDB JustDoTheBest
                    '1091': '140', // SA Gaming
                    '1097': '97',  // SA Gaming
                    '1102': '102', // SA Gaming
                    
                    // Other Games
                    '1138': '138', // RSG RSG 皇家电子
                    '1149': '149', // RSG RSG 皇家电子
                    '1172': '172', // EG4 Evolution
                    '1184': '184', // BTG Big Time Gaming
                    '1185': '185', // NLC No Limit City
                    '1203': '203', // AUX AVATAR UX
                    '1240': '240', // Other
                    '1241': '241', // Other
                    
                    // Additional mappings based on backend-tcg
                    '1016': '16',  // Additional
                    '1027': '27',  // DG Casino
                    '1039': '39',  // PP Pragmatic Play
                    '1043': '43',  // Additional
                    '1054': '54',  // SBO SBOBET
                    '1055': '55',  // JDB JustDoTheBest
                    '1076': '76',  // Additional
                    '1098': '98',  // PG Pocket Games Soft
                    '1118': '118', // WM WM CASINO
                    '1140': '140', // JL JILI 吉利
                    '1141': '141', // Additional
                    '1147': '147', // Additional
                    '1157': '157', // Additional
                    '1162': '162', // Additional
                    '1173': '173', // PS PLAYSTAR
                    '1174': '174', // SB Saba Sports
                    '1193': '193', // SPB Spribe
                    '1202': '202', // WS168 WS168 Cockfight
                    '1420': '420'  // TCG_VNLOTT
                };
                
                const tcgProductType = tcgProductMapping[product.product_type] || product.product_type;
                const referenceNo = UTIL.randomInteger(100000000000, 999999999999);
                
                console.log(`📤 Calling userFullTransfer for: ${product.product_code} (${product.product_type} -> ${tcgProductType})`);
                console.log(`📤 API Params: username=${user.username}, product_type=${tcgProductType}, reference_no=${referenceNo}`);
                
                transferPromises.push(
                    GsService.userFullTransfer(
                        user.username,
                        tcgProductType,
                        referenceNo
                    ).then(result => {
                        console.log(`📤 userFullTransfer response for ${product.product_code}:`, JSON.stringify(result, null, 2));
                        return { product: product.product_code, result };
                    }).catch(error => {
                        console.log(`❌ userFullTransfer error for ${product.product_code}:`, error.message);
                        return { product: product.product_code, error: error.message };
                    })
                );
            }
            
            console.log(`⏳ Waiting for all transfer results...`);
            const transferResults = await Promise.allSettled(transferPromises);
            
            console.log(`📊 Processing ${transferResults.length} transfer results`);
            
            for (const result of transferResults) {
                if (result.status === "fulfilled" && result.value) {
                    const transferResult = result.value;
                    console.log(`✅ Transfer result for ${transferResult.product}:`, transferResult.result);
                    
                    if (transferResult.result && transferResult.result.status === 0) {
                        const amount = transferResult.result.amount || 0;
                        totalPoint += amount;
                        console.log(`💰 Added ${amount} points from ${transferResult.product}, total: ${totalPoint}`);
                    }
                } else if (result.status === "rejected") {
                    console.log(`❌ Transfer failed:`, result.reason);
                }
            }
            
            console.log(`🎯 Total points collected: ${totalPoint}`);
            
            const amountUpdate = Math.floor(totalPoint * 1000);
            const beforeBalance = user.balance;
            user.balance += amountUpdate;
            await user.save();
            
            console.log(`💰 Balance updated: ${beforeBalance} -> ${user.balance} (+${amountUpdate})`);
            
            // Lưu balance fluctuation
            console.log(`💾 Saving balance fluctuation for ReturnAllPointsToProvider`);
            await AppUserBalanceFluctModel.createBalaceFluct(
                null, // admin_uid
                null, // admin_username
                user.id, // uid
                user.username, // username
                AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS, // action_type
                AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.GAME_TRANSFER_FROM, // type
                AppUserBalanceFluctModel.GAME_NAME.GAME_API, // game_name
                "ALL", // game_type
                null, // room_code
                null, // session
                amountUpdate, // amount
                beforeBalance, // before_balance
                user.balance, // after_balance
                `Thu hồi ${UTIL.numberWithCommas(totalPoint)} điểm về tài khoản chính - cộng ${UTIL.numberWithCommas(amountUpdate)}` // note
            );
            
            console.log(`✅ ReturnAllPointsToProvider completed successfully`);
            console.log(`🎉 Final result:`, {
                user: user.username,
                total_points_collected: totalPoint,
                amount_added_to_wallet: amountUpdate,
                new_balance: user.balance
            });
            
            return RESP_DATA.SUCCESS({
                status: true,
                balanceReturn: amountUpdate,
                totalPoint: totalPoint,
                user: {
                    id: user.id,
                    username: user.username,
                    balance: user.balance
                },
                msg: "Thu hồi điểm thành công!",
                code: 200
            });
            
        } catch (error) {
            console.log(`💥 ReturnAllPointsToProvider error:`, {
                user: user.username,
                error: error.message,
                stack: error.stack
            });
            
            return RESP_DATA.ERROR(
                CODE_ENUM.ERROR_SERVER.WRONG,
                TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
            );
        }
    },
    
    // Lấy số dư game - tương tự backend-tcg wallets
    GetGameBalance: async (user, product_type) => {
        try {
            console.log(`🔍 GetGameBalance started for user: ${user.username} (${user.uid})`);
            console.log(`🎮 Product type: ${product_type}`);
            
            // Kiểm tra product type
            const product = await GameApiProductListModel.findOne({
                where: { product_type }
            });
            
            console.log(`📋 Product found:`, product ? {
                product_code: product.product_code,
                product_type: product.product_type,
                product_api: product.product_api,
                status: product.status
            } : 'Not found');
            
            if (!product) {
                console.log(`❌ Product not found for product_type: ${product_type}`);
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_PAGE.NOT_FOUND,
                    "Loại game không tồn tại!"
                );
            }
            
            // Lấy API config
            const apiConfig = await GameApiConfigModel.findOne({
                where: { api_name: product.product_api }
            });
            
            console.log(`⚙️ API Config found:`, apiConfig ? {
                api_name: apiConfig.api_name,
                status: apiConfig.status
            } : 'Not found');
            
            if (!apiConfig) {
                console.log(`❌ API config not found for api_name: ${product.product_api}`);
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_PAGE.NOT_FOUND,
                    "Cấu hình API không tồn tại!"
                );
            }
            
            // Tạo GsService instance
            const GsService = new GsApiService(apiConfig.api_config);
            
            // Map product_type cho TCGaming API (mapping đầy đủ tất cả)
            const tcgProductMapping = {
                // TCG Gaming
                '1002': '2',   // TCG LOTTO
                '1004': '4',   // AG AsiaGaming
                '1006': '6',   // MGS MicroGaming
                '1007': '7',   // MGS MicroGaming
                '1009': '9',   // MGS MicroGaming
                '1012': '12',  // MGS MicroGaming
                
                // Casino Games
                '1020': '118', // WM CASINO
                '1022': '112', // SEX SEXY AWC
                '1046': '47',  // BTI Sports
                '1052': '52',  // BTI Sports
                '1064': '64',  // BTI Sports
                '1065': '65',  // BTI Sports
                '1079': '79',  // BB BBIN
                '1085': '55',  // JDB JustDoTheBest
                '1091': '140', // SA Gaming
                '1097': '97',  // SA Gaming
                '1102': '102', // SA Gaming
                
                // Other Games
                '1138': '138', // RSG RSG 皇家电子
                '1149': '149', // RSG RSG 皇家电子
                '1172': '172', // EG4 Evolution
                '1184': '184', // BTG Big Time Gaming
                '1185': '185', // NLC No Limit City
                '1203': '203', // AUX AVATAR UX
                '1240': '240', // Other
                '1241': '241', // Other
                
                // Additional mappings based on backend-tcg
                '1016': '16',  // Additional
                '1027': '27',  // DG Casino
                '1039': '39',  // PP Pragmatic Play
                '1043': '43',  // Additional
                '1054': '54',  // SBO SBOBET
                '1055': '55',  // JDB JustDoTheBest
                '1076': '76',  // Additional
                '1098': '98',  // PG Pocket Games Soft
                '1118': '118', // WM WM CASINO
                '1140': '140', // JL JILI 吉利
                '1141': '141', // Additional
                '1147': '147', // Additional
                '1157': '157', // Additional
                '1162': '162', // Additional
                '1173': '173', // PS PLAYSTAR
                '1174': '174', // SB Saba Sports
                '1193': '193', // SPB Spribe
                '1202': '202', // WS168 WS168 Cockfight
                '1420': '420'  // TCG_VNLOTT
            };
            
            const tcgProductType = tcgProductMapping[product.product_type] || product.product_type;
            
            console.log(`🔄 Product type mapping: ${product.product_type} -> ${tcgProductType}`);
            
            // Gọi TCGaming API để lấy số dư game
            console.log(`📞 Calling TCGaming API: getBalance`);
            console.log(`📞 API Params: username=${user.username}, product_type=${tcgProductType}`);
            
            const balanceResult = await GsService.getBalance(
                user.username,
                tcgProductType
            );
            
            console.log(`📞 TCGaming Balance Result:`, JSON.stringify(balanceResult, null, 2));
            
            if (balanceResult && balanceResult.status === 0) {
                console.log(`✅ GetGameBalance success: balance=${balanceResult.balance || 0}`);
                return RESP_DATA.SUCCESS({
                    status: true,
                    balance: balanceResult.balance || 0,
                    msg: "success",
                    code: 200
                });
            } else {
                const errorMessage = balanceResult?.error_desc || "Lỗi không xác định";
                console.log(`❌ GetGameBalance failed: ${errorMessage}`);
                return RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_SERVER.WRONG,
                    errorMessage
                );
            }
            
        } catch (error) {
            console.log(`💥 GetGameBalance error:`, {
                user: user.username,
                product_type: product_type,
                error: error.message,
                stack: error.stack
            });
            
            return RESP_DATA.ERROR(
                CODE_ENUM.ERROR_SERVER.WRONG,
                TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
            );
        }
    }
};
