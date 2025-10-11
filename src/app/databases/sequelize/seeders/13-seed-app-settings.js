"use strict";

const tableName = "app_settings";

module.exports = {
       // inseft data
       async up(queryInterface, Sequelize) {
              return await queryInterface.bulkInsert(
                     tableName, // table name
                     [
                            {
                                   key: "contact_phone",
                                   value: "+79651393919",
                                   description: "Số điện thoại liên hệ",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "contact_zalo",
                                   value: "http://me/zok102",
                                   description: "Liên kết Zalo",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "contact_facebook",
                                   value: "https://www.facebook.com/zok102.Official",
                                   description: "Liên kết Facebook",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "contact_youtube",
                                   value: "https://me/zok102",
                                   description: "Liên kết Youtube",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "contact_telegram_group",
                                   value: "https://t.me/zok102_BOT",
                                   description: "Liên kết Telegram",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "telegram_bot_url",
                                   value: "https://t.me/zok102_BOT",
                                   description: "Liên kết Telegram Bot",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "banner",
                                   value: "https://kunkey.github.io/demo-bestgate/web/public/BANNER1-min.png\nhttps://kunkey.github.io/demo-bestgate/web/public/BANNER2-min.png\nhttps://kunkey.github.io/demo-bestgate/web/public/BANNER3-min.png\nhttps://kunkey.github.io/demo-bestgate/web/public/BANNER4-min.png\nhttps://kunkey.github.io/demo-bestgate/web/public/BANNER5-min.png",
                                   description: "Banner",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "news",
                                   value: "Chức năng bạn dẫn với ZOK102\nHệ thống game UY TÍN!!!",
                                   description: "Tin tức",
                                   createdAt: new Date("2025-05-15T02:08:19.000Z"),
                                   updatedAt: new Date("2025-06-11T13:29:28.000Z"),
                            },
                            {
                                   key: "contact_livechat",
                                   value: "https://direct.lc.chat/19179653/",
                                   description: "Liên hệ Livechat",
                                   createdAt: new Date("2025-05-26T18:02:59.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_by_period_time",
                                   value: "daily",
                                   description: "Thời gian hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_at_hour",
                                   value: "12:00",
                                   description: "Thời gian hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_percent_game_lottery",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_percent_game_sport",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_percent_game_api",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_percent_game_system",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_type",
                                   value: "valid_bet",
                                   description: "Loại cược hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_user_status",
                                   value: "on",
                                   description: "Trạng thái hoàn trả cược cho người chơi",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_status",
                                   value: "on",
                                   description: "Trạng thái hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_type",
                                   value: "valid_bet",
                                   description: "Loại cược hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_by_period_time",
                                   value: "weekly",
                                   description: "Thời gian hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_at_hour",
                                   value: "12:00",
                                   description: "Thời gian hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_percent_game_lottery",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_percent_game_sport",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_percent_game_api",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                            {
                                   key: "refund_bet_agent_percent_game_system",
                                   value: "1",
                                   description: "Phần trăm hoàn trả cược cho đại lý",
                                   createdAt: new Date("2025-06-13T13:44:26.000Z"),
                                   updatedAt: new Date("2025-06-13T13:44:26.000Z"),
                            },
                     ],
                     {
                            ignoreDuplicates: true
                     },
              );
       },
       // rollback when fail.
       async down(queryInterface, Sequelize) {
              return await queryInterface.bulkDelete(tableName, null, {});
       },
};
