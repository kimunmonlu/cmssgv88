const TELEGRAM_BOT = require("./index");

/**
 * Chia nhỏ tin nhắn Telegram khi vượt quá giới hạn ký tự
 * @param {string} chat_id - ID chat Telegram
 * @param {string} headerTable - Tiêu đề bảng
 * @param {string} bodyTable - Nội dung bảng
 * @param {string} footerTable - Chân bảng
 * @param {object} options - Tùy chọn gửi tin nhắn
 * @param {number} maxLength - Độ dài tối đa mỗi tin nhắn (mặc định 3000)
 */
const splitAndSendMessage = async (chat_id, headerTable, bodyTable, footerTable, options = {}, maxLength = 3000) => {
       try {
              // Tạo tin nhắn hoàn chỉnh
              const fullMessage = `\`\`\`\n${headerTable}\n${bodyTable}\n${footerTable}\n\`\`\``;

              // Nếu tin nhắn không vượt quá giới hạn, gửi bình thường
              if (fullMessage.length <= maxLength) {
                     return await TELEGRAM_BOT.sendMessage(chat_id, fullMessage, options);
              }

              // Chia nhỏ tin nhắn
              const messages = [];

              // Tin nhắn đầu tiên với tiêu đề
              const firstMessage = `\`\`\`\n${headerTable}\n\`\`\``;
              messages.push(firstMessage);

              // Chia nhỏ body table
              const bodyLines = bodyTable.split('\n');
              let currentMessage = '';
              let messageCount = 1;

              for (let i = 0; i < bodyLines.length; i++) {
                     const line = bodyLines[i];

                     // Nếu thêm dòng này vượt quá giới hạn
                     if ((currentMessage + line + '\n').length > maxLength - 50) { // Để lại khoảng trống cho markdown
                            if (currentMessage.trim()) {
                                   messages.push(`\`\`\`\n${currentMessage.trim()}\n\`\`\``);
                                   messageCount++;
                            }
                            currentMessage = line + '\n';
                     } else {
                            currentMessage += line + '\n';
                     }
              }

              // Thêm phần còn lại của body
              if (currentMessage.trim()) {
                     messages.push(`\`\`\`\n${currentMessage.trim()}\n\`\`\``);
              }

              // Tin nhắn cuối với footer
              if (footerTable.trim()) {
                     messages.push(`\`\`\`\n${footerTable}\n\`\`\``);
              }

              // Gửi từng tin nhắn
              const results = [];
              for (let i = 0; i < messages.length; i++) {
                     const message = messages[i];
                     const result = await TELEGRAM_BOT.sendMessage(chat_id, message, options);
                     results.push(result);

                     // Delay nhỏ giữa các tin nhắn để tránh rate limit
                     if (i < messages.length - 1) {
                            await new Promise(resolve => setTimeout(resolve, 100));
                     }
              }

              return {
                     success: true,
                     messageCount: messages.length,
                     results: results
              };

       } catch (error) {
              console.error("Error splitting and sending message:", error);
              return {
                     success: false,
                     error: error.message
              };
       }
};

/**
 * Chia nhỏ tin nhắn với format đơn giản hơn
 * @param {string} chat_id - ID chat Telegram
 * @param {string} message - Tin nhắn cần gửi
 * @param {object} options - Tùy chọn gửi tin nhắn
 * @param {number} maxLength - Độ dài tối đa mỗi tin nhắn (mặc định 3000)
 */
const splitSimpleMessage = async (chat_id, message, options = {}, maxLength = 3000) => {
       try {
              // Nếu tin nhắn không vượt quá giới hạn, gửi bình thường
              if (message.length <= maxLength) {
                     return await TELEGRAM_BOT.sendMessage(chat_id, message, options);
              }

              // Chia nhỏ tin nhắn theo dòng
              const lines = message.split('\n');
              const messages = [];
              let currentMessage = '';

              for (let i = 0; i < lines.length; i++) {
                     const line = lines[i];

                     // Nếu thêm dòng này vượt quá giới hạn
                     if ((currentMessage + line + '\n').length > maxLength) {
                            if (currentMessage.trim()) {
                                   messages.push(currentMessage.trim());
                            }
                            currentMessage = line + '\n';
                     } else {
                            currentMessage += line + '\n';
                     }
              }

              // Thêm phần còn lại
              if (currentMessage.trim()) {
                     messages.push(currentMessage.trim());
              }

              // Gửi từng tin nhắn
              const results = [];
              for (let i = 0; i < messages.length; i++) {
                     const messageText = messages[i];
                     const result = await TELEGRAM_BOT.sendMessage(chat_id, messageText, options);
                     results.push(result);

                     // Delay nhỏ giữa các tin nhắn
                     if (i < messages.length - 1) {
                            await new Promise(resolve => setTimeout(resolve, 100));
                     }
              }

              return {
                     success: true,
                     messageCount: messages.length,
                     results: results
              };

       } catch (error) {
              console.error("Error splitting simple message:", error);
              return {
                     success: false,
                     error: error.message
              };
       }
};

module.exports = {
       splitAndSendMessage,
       splitSimpleMessage
};
