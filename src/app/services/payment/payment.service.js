const ActionLocker = require("@Utils/actionLocker");
const { AppPaymentBankSupportListModel } = require("@Models/app/payment/payment_bank_support_list.model");
const { AppPaymentConfigModel } = require("@Models/app/payment/payment_config.model");
const { AppPaymentManualBankListModel } = require("@Models/app/payment/payment_manual_bank_list.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const PaymentTransactionService = require("@Services/payment/payment_transaction.service");
const PaymentLibrary = require("@Libs/payment/sieuthibanca");
const PayspecLibrary = require("@Libs/payment/payspec");
const OkepayLibrary = require("@Libs/payment/okepay");
const QRCode = require("@Utils/qrcode");
const { AppUserModel } = require("@Models/app/user/user.model");

/*** BALANCE FLUCTUATION ***/
const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");

module.exports = {
       GetBankSupportList: async () => {
              const cacheAction = {
                     key: `app:payment:get_bank_support_list`,
                     time: 60,
              };
              const checkRedis = await REDIS.get(cacheAction.key);
              if (checkRedis) return RESP_DATA.SUCCESS(checkRedis, TEXT_ENUM.SUCCESS);
              const data = await AppPaymentBankSupportListModel.findAll();
              REDIS.setex(cacheAction.key, cacheAction.time, data);
              return RESP_DATA.SUCCESS(data, TEXT_ENUM.SUCCESS);
       },
       GetFinanceList: async (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) => {
              const [total, data] = await Promise.all([
                     AppPaymentTransactionModel.count({
                            where: match,
                            distinct,
                     }), // Count query
                     AppPaymentTransactionModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       DEPOSIT: {
              GetConfig: async () => {
                     const config = await AppPaymentConfigModel.findAll({
                            where: {
                                   transaction_type: AppPaymentConfigModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                            },
                     });
                     const manualBankList = await AppPaymentManualBankListModel.findAll();

                     const schemaObject = {};

                     await Promise.all(
                            Object.values(AppPaymentConfigModel.GATE_NAME_ENUM).map(async (paymentGateName) => {
                                   schemaObject[paymentGateName] = {};
                                   Object.values(AppPaymentConfigModel.GATE_TYPE_ENUM).map(async (paymentGateType) => {
                                          schemaObject[paymentGateName][paymentGateType] = {
                                                 config: {},
                                                 data: [],
                                          };

                                          const paymentConfig = config.find((item) => {
                                                 return (
                                                        item.gate_name === paymentGateName &&
                                                        item.gate_type === paymentGateType
                                                 );
                                          });

                                          schemaObject[paymentGateName][paymentGateType].config = {
                                                 status: paymentConfig.status,
                                                 ...paymentConfig.config,
                                          };

                                          const manualBankListData = manualBankList.filter((item) => {
                                                 return item.gate_name === paymentGateName;
                                          });

                                          schemaObject[paymentGateName]["manual"].data = manualBankListData;
                                   });
                            }),
                     );

                     return schemaObject;
              },
              Bank: {
                     Auto: {
                            CreateTransaction: async (req) => {
                                   const lockAction = {
                                          key: `app:user:payment:deposit:bank:auto:${req.user.id}`,
                                          time: 5000, // ms
                                   };

                                   let response = {};

                                   const actionHandle = await ActionLocker.lockAndRun(
                                          lockAction.key,
                                          async () => {
                                                 const paymentConfig = await AppPaymentConfigModel.findOne({
                                                        where: {
                                                               gate_name: AppPaymentConfigModel.GATE_NAME_ENUM.BANK,
                                                               gate_type: AppPaymentConfigModel.GATE_TYPE_ENUM.AUTO,
                                                               transaction_type:
                                                                      AppPaymentConfigModel.TRANSACTION_TYPE_ENUM
                                                                             .DEPOSIT,
                                                        },
                                                 });
                                                 if (!paymentConfig)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Payment config not found!",
                                                        ));
                                                 if (
                                                        paymentConfig.status !==
                                                        AppPaymentConfigModel.GATE_STATUS_ENUM.ACTIVE
                                                 )
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Phương thức thanh toán này đang được bảo trì!",
                                                        ));

                                                 const { amount } = req.body;
                                                 if (
                                                        amount < paymentConfig.config.min ||
                                                        amount > paymentConfig.config.max
                                                 )
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Số tiền không hợp lệ!",
                                                        ));

                                                 let transaction_id = await PaymentTransactionService.createUniqueTransId();

                                                 if (!transaction_id)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Lỗi hệ thống!",
                                                        ));

                                                 const createTransaction =
                                                        await OkepayLibrary.createRequest(
                                                               transaction_id,
                                                               amount,
                                                        );

                                                 if (!createTransaction)
                                                        return (response = RESP_DATA.ERROR(
                                                               500,
                                                               createTransaction,
                                                               "Lỗi hệ thống!",
                                                        ));


                                                 console.log(createTransaction);

                                                 if (createTransaction.status !== true)
                                                        return (response = RESP_DATA.ERROR(
                                                               500,
                                                               "Tạo giao dịch thất bại!",
                                                               createTransaction.msg,
                                                        ));

                                                 const data = createTransaction;

                                                 transaction_id = data.data.orderCode;

                                                 // const qrCodeBase64 = (data?.qr_data) ? await QRCode(data.qr_data) : null;
                                                 const qrCodeBase64 = data?.qr_base64 ? data.qr_base64 : null;
                                                 const dataConvert = {
                                                        transaction_id,
                                                        bank: " ",
                                                        bank_code: " ",
                                                        bank_account_number: " ",
                                                        bank_account_name: " ",
                                                        bank_content: " ",
                                                        amount: amount,
                                                        payment_url: data.data.checkoutUrl,
                                                        bank_status: data.data.orderCode,
                                                        qr_data: " ",
                                                        qr_image: qrCodeBase64,
                                                 };

                                                 const paymentTransaction = await AppPaymentTransactionModel.create({
                                                        uid: req.user.id,
                                                        username: req.user.username,
                                                        gate_name: AppPaymentTransactionModel.GATE_NAME_ENUM.BANK,
                                                        gate_type: AppPaymentTransactionModel.GATE_TYPE_ENUM.AUTO,
                                                        transaction_id,
                                                        transaction_type:
                                                               AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                                        regAmount: amount, // số tiền đăng ký
                                                        actAmount: 0, // số tiền thực tế - tạm = 0 chờ xử lý
                                                        recAmount: 0, // số tiền nhận được = 0 chờ xử lý
                                                        feePercent: paymentConfig.config.fee, // phí
                                                        feeAmount: UTIL.getFeeAmount(amount, paymentConfig.config.fee), // phí
                                                        status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM
                                                               .PROCESSING,
                                                        transaction_info: JSON.stringify(dataConvert),
                                                        transaction_data: {
                                                               ...createTransaction,
                                                        },
                                                        bank_code: " ",
                                                        bank_account_number: " ",
                                                        bank_account_name: " ",
                                                 });

                                                 // console.log(paymentTransaction);

                                                 const initTaskCheckPaymentOrder = require("@Loaders/payment");
                                                 await initTaskCheckPaymentOrder.DEPOSIT.createTask(transaction_id, createTransaction.data.orderCode);

                                                 // Đăng ký webhook PayOS nếu chưa có
                                                 const { registerWebhook } = require("@Libs/payment/okepay");
                                                 const config = require("@Configs/lib/payment/okepay/config");
                                                 await registerWebhook(config.webhookUrl);

                                                 return (response = RESP_DATA.SUCCESS(
                                                        dataConvert,
                                                        "Tạo giao dịch thành công!",
                                                 ));
                                          },
                                          lockAction.time,
                                          false,
                                   ); // Lock 300ms

                                   if (!actionHandle) return RESP_DATA.ERROR(500, "Bạn thao tác quá nhanh!");
                                   return response;
                            },
                     },
              },
              QrCode: {
                     Auto: {
                            CreateTransaction: async (req) => {
                                   const lockAction = {
                                          key: `app:user:payment:deposit:qrcode:auto:${req.user.id}`,
                                          time: 5000, // ms
                                   };

                                   let response = {};

                                   const actionHandle = await ActionLocker.lockAndRun(
                                          lockAction.key,
                                          async () => {
                                                 const paymentConfig = await AppPaymentConfigModel.findOne({
                                                        where: {
                                                               gate_name: AppPaymentConfigModel.GATE_NAME_ENUM.QRCODE,
                                                               gate_type: AppPaymentConfigModel.GATE_TYPE_ENUM.AUTO,
                                                               transaction_type:
                                                                      AppPaymentConfigModel.TRANSACTION_TYPE_ENUM
                                                                             .DEPOSIT,
                                                        },
                                                 });
                                                 if (!paymentConfig)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Payment config not found!",
                                                        ));
                                                 if (
                                                        paymentConfig.status !==
                                                        AppPaymentConfigModel.GATE_STATUS_ENUM.ACTIVE
                                                 )
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Phương thức thanh toán này đang được bảo trì!",
                                                        ));

                                                 const { amount } = req.body;
                                                 if (
                                                        amount < paymentConfig.config.min ||
                                                        amount > paymentConfig.config.max
                                                 )
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Số tiền không hợp lệ!",
                                                        ));

                                                 const transaction_id =
                                                        await PaymentTransactionService.createUniqueTransId();
                                                 if (!transaction_id)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Lỗi hệ thống!",
                                                        ));

                                                 const createTransaction =
                                                        await OkepayLibrary.DEPOSIT.createRequestBankDeposit(
                                                               transaction_id,
                                                               amount,
                                                        );

                                                 if (!createTransaction)
                                                        return (response = RESP_DATA.ERROR(
                                                               500,
                                                               createTransaction,
                                                               "Lỗi hệ thống!",
                                                        ));

                                                 if (createTransaction.status !== "success")
                                                        return (response = RESP_DATA.ERROR(
                                                               500,
                                                               "Tạo giao dịch thất bại!",
                                                               createTransaction.msg,
                                                        ));

                                                 const data = createTransaction;

                                                 // const qrCodeBase64 = (data?.qr_data) ? await QRCode(data.qr_data) : null;
                                                 const qrCodeBase64 = data?.qr_base64 ? data.qr_base64 : null;

                                                 const dataConvert = {
                                                        transaction_id,
                                                        bank: data.type_bank,
                                                        bank_code: data.type_bank,
                                                        bank_account_number: data.stk,
                                                        bank_account_name: data.name,
                                                        bank_content: data.comment,
                                                        amount: amount,
                                                        payment_url: data.url_pay,
                                                        bank_status: data.url_pay,
                                                        qr_data: data.qr,
                                                        qr_image: qrCodeBase64,
                                                 };

                                                 const paymentTransaction = await AppPaymentTransactionModel.create({
                                                        uid: req.user.id,
                                                        username: req.user.username,
                                                        gate_name: AppPaymentTransactionModel.GATE_NAME_ENUM.QRCODE,
                                                        gate_type: AppPaymentTransactionModel.GATE_TYPE_ENUM.AUTO,
                                                        transaction_id,
                                                        transaction_type:
                                                               AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                                        regAmount: amount, // số tiền đăng ký
                                                        actAmount: 0, // số tiền thực tế - tạm = 0 chờ xử lý
                                                        recAmount: 0, // số tiền nhận được = 0 chờ xử lý
                                                        feePercent: paymentConfig.config.fee, // phí
                                                        feeAmount: UTIL.getFeeAmount(amount, paymentConfig.config.fee), // phí
                                                        status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM
                                                               .PROCESSING,
                                                        transaction_info: JSON.stringify(dataConvert),
                                                        transaction_data: {
                                                               ...createTransaction,
                                                        },
                                                        bank_code: dataConvert.bank_code,
                                                        bank_account_number: dataConvert.bank_account_number,
                                                        bank_account_name: dataConvert.bank_account_name,
                                                 });

                                                 return (response = RESP_DATA.SUCCESS(
                                                        dataConvert,
                                                        "Tạo giao dịch thành công!",
                                                 ));
                                          },
                                          lockAction.time,
                                          false,
                                   ); // Lock 300ms

                                   if (!actionHandle) return RESP_DATA.ERROR(500, "Bạn thao tác quá nhanh!");
                                   return response;
                            },
                     },
              },
              Usdt: {
                     Auto: {
                            CreateTransaction: async (req) => {
                                   const lockAction = {
                                          key: `app:user:payment:deposit:usdt:auto:${req.user.id}`,
                                          time: 5000, // ms
                                   };

                                   let response = {};

                                   const actionHandle = await ActionLocker.lockAndRun(
                                          lockAction.key,
                                          async () => {
                                                 const paymentConfig = await AppPaymentConfigModel.findOne({
                                                        where: {
                                                               gate_name: AppPaymentConfigModel.GATE_NAME_ENUM.USDT,
                                                               gate_type: AppPaymentConfigModel.GATE_TYPE_ENUM.AUTO,
                                                               transaction_type:
                                                                      AppPaymentConfigModel.TRANSACTION_TYPE_ENUM
                                                                             .DEPOSIT,
                                                        },
                                                 });
                                                 if (!paymentConfig)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Payment config not found!",
                                                        ));
                                                 if (
                                                        paymentConfig.status !==
                                                        AppPaymentConfigModel.GATE_STATUS_ENUM.ACTIVE
                                                 )
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Phương thức thanh toán này đang được bảo trì!",
                                                        ));

                                                 const { network } = req.body;
                                                 // if (amount < paymentConfig.config.min || amount > paymentConfig.config.max) return response = RESP_DATA.ERROR(
                                                 //     CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 //     TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 //     "Số tiền không hợp lệ!"
                                                 // );

                                                 const transaction_id =
                                                        await PaymentTransactionService.createUniqueTransId();
                                                 if (!transaction_id)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Lỗi hệ thống!",
                                                        ));

                                                 const createTransaction =
                                                        await PaymentLibrary.DEPOSIT.createRequestUsdtDeposit(
                                                               transaction_id,
                                                               network,
                                                        );

                                                 if (!createTransaction)
                                                        return (response = RESP_DATA.ERROR(
                                                               500,
                                                               createTransaction,
                                                               "Lỗi hệ thống!",
                                                        ));

                                                 if (createTransaction.status !== 1)
                                                        return (response = RESP_DATA.ERROR(
                                                               500,
                                                               "Tạo giao dịch thất bại!",
                                                               createTransaction.msg,
                                                        ));

                                                 const { data } = createTransaction;

                                                 const qrCodeBase64 = data?.address ? await QRCode(data.address) : null;
                                                 const dataConvert = {
                                                        transaction_id,
                                                        network: data.type_address,
                                                        address: data.address,
                                                        qr_image: qrCodeBase64,
                                                 };

                                                 const paymentTransaction = await AppPaymentTransactionModel.create({
                                                        uid: req.user.id,
                                                        username: req.user.username,
                                                        gate_name: AppPaymentTransactionModel.GATE_NAME_ENUM.USDT,
                                                        gate_type: AppPaymentTransactionModel.GATE_TYPE_ENUM.AUTO,
                                                        transaction_id,
                                                        transaction_type:
                                                               AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.DEPOSIT,
                                                        regAmount: 0, // số tiền đăng ký
                                                        actAmount: 0, // số tiền thực tế - tạm = 0 chờ xử lý
                                                        recAmount: 0, // số tiền nhận được = 0 chờ xử lý
                                                        feePercent: paymentConfig.config.fee, // phí
                                                        feeAmount: 0, // phí = 0 chờ xử lý
                                                        status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM
                                                               .PROCESSING,
                                                        transaction_info: JSON.stringify(dataConvert),
                                                        transaction_data: {
                                                               ...createTransaction,
                                                        },
                                                        bank_code: dataConvert.network,
                                                        bank_account_number: dataConvert.address,
                                                        bank_account_name: null,
                                                 });

                                                 return (response = RESP_DATA.SUCCESS(
                                                        dataConvert,
                                                        "Lấy địa chỉ ví thành công!",
                                                 ));
                                          },
                                          lockAction.time,
                                   ); // Mở khóa luôn

                                   if (!actionHandle)
                                          return RESP_DATA.ERROR(500, "Bạn thao tác quá nhanh! Vui lòng chậm lại!");
                                   return response;
                            },
                     },
              },
       },
       WITHDRAW: {
              GetConfig: async () => {
                     const config = await AppPaymentConfigModel.findAll({
                            where: {
                                   transaction_type: AppPaymentConfigModel.TRANSACTION_TYPE_ENUM.WITHDRAW,
                            },
                     });
                     // const manualBankList = await AppPaymentManualBankListModel.findAll();

                     const schemaObject = {};

                     await Promise.all(
                            Object.values(AppPaymentConfigModel.GATE_NAME_ENUM).map(async (paymentGateName) => {
                                   schemaObject[paymentGateName] = {};
                                   Object.values(AppPaymentConfigModel.GATE_TYPE_ENUM).map(async (paymentGateType) => {
                                          schemaObject[paymentGateName][paymentGateType] = {
                                                 config: {},
                                                 data: [],
                                          };

                                          const paymentConfig = config.find((item) => {
                                                 return (
                                                        item.gate_name === paymentGateName &&
                                                        item.gate_type === paymentGateType
                                                 );
                                          });

                                          schemaObject[paymentGateName][paymentGateType].config = {
                                                 status: paymentConfig.status,
                                                 ...paymentConfig.config,
                                          };

                                          // const manualBankListData = manualBankList.filter(item => {
                                          //     return item.gate_name === paymentGateName;
                                          // });

                                          // schemaObject[paymentGateName]["manual"].data = manualBankListData;
                                   });
                            }),
                     );

                     return schemaObject;
              },
              Bank: {
                     Auto: {},
                     Manual: {
                            CreateTransaction: async (req) => {
                                   const lockAction = {
                                          key: `app:user:payment:withdraw:bank:manual:${req.user.id}`,
                                          time: 5000, // ms
                                   };

                                   let response = {};

                                   const actionHandle = await ActionLocker.lockAndRun(
                                          lockAction.key,
                                          async () => {
                                                 const paymentConfig = await AppPaymentConfigModel.findOne({
                                                        where: {
                                                               gate_name: AppPaymentConfigModel.GATE_NAME_ENUM.BANK,
                                                               gate_type: AppPaymentConfigModel.GATE_TYPE_ENUM.MANUAL,
                                                               transaction_type:
                                                                      AppPaymentConfigModel.TRANSACTION_TYPE_ENUM
                                                                             .WITHDRAW,
                                                        },
                                                 });
                                                 if (!paymentConfig)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Payment config not found!",
                                                        ));
                                                 if (
                                                        paymentConfig.status !==
                                                        AppPaymentConfigModel.GATE_STATUS_ENUM.ACTIVE
                                                 )
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Phương thức thanh toán này đang được bảo trì!",
                                                        ));

                                                 const {
                                                        amount,
                                                        bank_code,
                                                        bank_account_number,
                                                        bank_account_name,
                                                        bank_select_data,
                                                        otp,
                                                 } = req.body;
                                                 if (
                                                        amount < paymentConfig.config.min ||
                                                        amount > paymentConfig.config.max
                                                 )
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Số tiền không hợp lệ!",
                                                        ));

                                                 const user = await AppUserModel.findOne({
                                                        where: {
                                                               id: req.user.id,
                                                        },
                                                 });
                                                 if (!user)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_CODES.AccountNotFound,
                                                               TEXT_ENUM.ERROR_CODES.AccountNotFound,
                                                        ));

                                                 const beforeBalance = user.balance;

                                                 if (user.balance < amount)
                                                        return (response = RESP_DATA.ERROR(400, "Số dư không đủ!"));

                                                 const actAmount =
                                                        amount - UTIL.getFeeAmount(amount, paymentConfig.config.fee);

                                                 // CHECK OTP
                                                 const cacheAction = {
                                                        key: `app:user:security:get_otp:withdraw:${req.user.id}`,
                                                 };
                                                 const otpCode = await REDIS.get(cacheAction.key);
                                                 if (!otpCode || otpCode.code != otp)
                                                        return (response = RESP_DATA.ERROR(
                                                               400,
                                                               "Mã OTP không chính xác!",
                                                        ));
                                                 user.balance -= amount;
                                                 await user.save();
                                                 const afterBalance = user.balance;

                                                 REDIS.delete(cacheAction.key);

                                                 const transaction_id =
                                                        await PaymentTransactionService.createUniqueTransId();
                                                 if (!transaction_id)
                                                        return (response = RESP_DATA.ERROR(
                                                               CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                               "Lỗi hệ thống!",
                                                        ));

                                                 const paymentTransaction = await AppPaymentTransactionModel.create({
                                                        uid: req.user.id,
                                                        username: req.user.username,
                                                        gate_name: AppPaymentTransactionModel.GATE_NAME_ENUM.BANK,
                                                        gate_type: AppPaymentTransactionModel.GATE_TYPE_ENUM.MANUAL,
                                                        transaction_id,
                                                        transaction_type:
                                                               AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM
                                                                      .WITHDRAW,
                                                        regAmount: amount, // số tiền đăng ký
                                                        actAmount: actAmount, // số tiền thực tế - tạm = 0 chờ xử lý
                                                        recAmount: actAmount, // số tiền nhận được = 0 chờ xử lý
                                                        feePercent: paymentConfig.config.fee, // phí
                                                        feeAmount: UTIL.getFeeAmount(amount, paymentConfig.config.fee), // phí
                                                        status: AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM
                                                               .PENDING,
                                                        transaction_info: JSON.stringify({}),
                                                        transaction_data: {
                                                               bank_code,
                                                               bank_account_number,
                                                               bank_account_name,
                                                               bank_select_data,
                                                        },
                                                        bank_code,
                                                        bank_account_number,
                                                        bank_account_name,
                                                 });

                                                 await AppUserBalanceFluctModel.createBalaceFluct(
                                                        null,
                                                        null,
                                                        req.user.id,
                                                        req.user.username,
                                                        AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.MINUS,
                                                        AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.PAYMENT_WITHDRAW,
                                                        null,
                                                        null,
                                                        null,
                                                        null,
                                                        amount,
                                                        beforeBalance,
                                                        afterBalance,
                                                        `Tạo đơn rút tiền ${UTIL.numberWithCommas(amount)}, phí ${UTIL.numberWithCommas(UTIL.getFeeAmount(amount, paymentConfig.config.fee))}. Mã giao dịch: ${transaction_id}`,
                                                 );

                                                 // gửi thông báo tới người nhận
                                                 MAIN_SOCKET.UTIL.emitTo(
                                                        req.user.id,
                                                        SOCKET_RESP_DATA(SOCKET_EVENT.USER, {
                                                               user: {
                                                                      balance: user.balance,
                                                               },
                                                        }),
                                                        MAIN_SOCKET.users,
                                                 );

                                                 MAIN_SOCKET.UTIL.broadcast(
                                                        MAIN_SOCKET.admins,
                                                        SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                                               notify_type: "payment",
                                                               notify_data: {
                                                                      type: "withdraw",
                                                                      user: req.user,
                                                                      amount,
                                                                      transaction_id,
                                                               },
                                                        }),
                                                 );

                                                 return (response = RESP_DATA.SUCCESS(
                                                        paymentTransaction,
                                                        "Tạo yêu cầu rút tiền thành công!",
                                                 ));
                                          },
                                          lockAction.time,
                                          false,
                                   ); // Lock 300ms

                                   if (!actionHandle) return RESP_DATA.ERROR(500, "Bạn thao tác quá nhanh!");
                                   return response;
                            },
                     },
              },
       },
       GetDepositList: async (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) => {
              const [total, data] = await Promise.all([
                     AppPaymentTransactionModel.count({
                            where: match,
                            distinct,
                     }), // Count query
                     AppPaymentTransactionModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       GetWithdrawList: async (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) => {
              const [total, data] = await Promise.all([
                     AppPaymentTransactionModel.count({
                            where: match,
                            distinct,
                     }), // Count query
                     AppPaymentTransactionModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       UpdateWithdrawOrder: async (admin, transaction_id, status) => {
              const lockAction = {
                     key: `cms:payment:withdraw:bank:auto:update_order${transaction_id}`,
                     time: 5000, // ms
              };

              let response = {};

              const actionHandle = await ActionLocker.lockAndRun(
                     lockAction.key,
                     async () => {
                            const paymentTransaction = await AppPaymentTransactionModel.findOne({
                                   where: { transaction_id },
                            });
                            if (!paymentTransaction)
                                   return (response = RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Giao dịch không tồn tại!",
                                   ));

                            if (
                                   paymentTransaction.status !==
                                   AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PENDING
                            )
                                   return (response = RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Giao dịch không thể cập nhật trạng thái!",
                                   ));

                            const user = await AppUserModel.findOne({
                                   where: { id: paymentTransaction.uid },
                            });
                            if (!user)
                                   return (response = RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Người dùng không tồn tại!",
                                   ));
                            const beforeBalance = user.balance;

                            if (status === AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PENDING)
                                   return (response = RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Vui lòng chọn trạng thái cập nhật!",
                                   ));

                            if (status === AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.ERROR) {
                                   user.balance += paymentTransaction.regAmount;
                                   const afterBalance = user.balance;
                                   await user.save();

                                   await AppUserBalanceFluctModel.createBalaceFluct(
                                          admin.id, // admin thao tác
                                          admin.username, // admin thao tác
                                          user.id,
                                          user.username,
                                          AppUserBalanceFluctModel.TRANSACTION_ACTION_TYPE_ENUM.PLUS,
                                          AppUserBalanceFluctModel.TRANSACTION_TYPE_ENUM.PAYMENT_WITHDRAW_REJECT,
                                          null,
                                          null,
                                          null,
                                          null,
                                          paymentTransaction.regAmount,
                                          beforeBalance,
                                          afterBalance,
                                          `Hoàn đơn rút tiền thất bại ${UTIL.numberWithCommas(paymentTransaction.regAmount)}. Mã giao dịch: ${paymentTransaction.transaction_id}`,
                                   );

                                   paymentTransaction.status = AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.ERROR;
                                   await paymentTransaction.save();

                                   return (response = RESP_DATA.SUCCESS(
                                          paymentTransaction,
                                          "Cập nhật trạng thái thành công!",
                                   ));
                            }

                            if (status === AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS) {
                                   const getBankInfo = await AppPaymentBankSupportListModel.findOne({
                                          where: {
                                                 gate_name: AppPaymentBankSupportListModel.GATE_NAME_ENUM.BANK,
                                                 code: paymentTransaction.bank_code,
                                                 allow_withdraw:
                                                        AppPaymentBankSupportListModel.ALLOW_WITHDRAW_ENUM.TRUE,
                                          },
                                   });

                                   if (!getBankInfo)
                                          return (response = RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Ngân hàng không tồn tại!",
                                          ));

                                   if (getBankInfo.status !== AppPaymentBankSupportListModel.STATUS_ENUM.ACTIVE)
                                          return (response = RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Ngân hàng đang bảo trì!",
                                          ));

                                   // const createTransaction = await PayspecLibrary.WITHDRAW.createRequestWithdrawBank(
                                   //        paymentTransaction.transaction_id,
                                   //        paymentTransaction.actAmount,
                                   //        getBankInfo.code_custom,
                                   //        paymentTransaction.bank_account_number,
                                   //        UTIL.nonAccentVietnamese(paymentTransaction.bank_account_name),
                                   // );

                                   // if (!createTransaction)
                                   //        return (response = RESP_DATA.ERROR(500, createTransaction, "Lỗi hệ thống!"));

                                   // if (createTransaction.status !== "success")
                                   //        return (response = RESP_DATA.ERROR(
                                   //               500,
                                   //               "Failed Post 3rd: " + createTransaction?.msg || "Lỗi hệ thống!",
                                   //               createTransaction.msg,
                                   //        ));

                                   // const data = createTransaction;

                                   paymentTransaction.status =
                                          AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.SUCCESS;
                                   paymentTransaction.transaction_info = JSON.stringify({});
                                   paymentTransaction.transaction_data = {};
                                   await paymentTransaction.save();

                                   return (response = RESP_DATA.SUCCESS(
                                          paymentTransaction,
                                          "Cập nhật trạng thái thành công!",
                                   ));
                            }
                     },
                     lockAction.time,
                     false,
              ); // Mở khóa luôn

              if (!actionHandle) return (response = RESP_DATA.ERROR(500, "Bạn thao tác quá nhanh! Vui lòng chậm lại!"));
              return response;
       },

       PaymentConfig: {
              GetSystemBankSupportList: async (page, limit, sort, match, assocScopes, distinct, attributes) => {
                     const [total, data] = await Promise.all([ // Count query
                            AppPaymentBankSupportListModel.count({
                                   // Count query
                                   where: match,
                                   distinct,
                            }),
                            AppPaymentBankSupportListModel.scope(assocScopes).findAll({
                                   // Data query
                                   where: match,
                                   // Data query
                                   offset: (page - 1) * limit,
                                   limit,
                                   order: [["id", sort]],
                                   attributes,
                                   distinct,
                            }),
                     ]);
              }
       }
};
