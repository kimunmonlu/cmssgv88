const env = require("@Env");
const ActionLocker = require("@Utils/actionLocker");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserTelegramModel } = require("@Models/app/telegram/telegram.model");

const validateWebhookBody = (body) => {
       // Kiểm tra xem có `update_id` trong body không
       if (!body || !body.update_id) {
              throw new Error("Missing update_id in webhook body");
       }
       // Kiểm tra xem có tin nhắn trong body không
       if (!body.message || !body.message.message_id) {
              throw new Error("Missing message data in webhook body");
       }
       const message = body.message;
       // Kiểm tra thông tin người gửi
       if (!message.from || !message.from.id || !message.from.first_name) {
              throw new Error("Missing 'from' user information");
       }
       // Kiểm tra thông tin chat
       if (!message.chat || !message.chat.id || !message.chat.type) {
              throw new Error("Missing chat information");
       }
       // Kiểm tra nội dung tin nhắn (nếu cần)
       if (void 0 != message.text) {
              if (!message.text || message.text.trim() === "") {
                     throw new Error("Missing or empty text message");
              }
       }
};

const TelegramBot_Controller = {
       ReceiveOtp: (telegramId) => {
              // console.log(telegramId);
       },
       ReceiveGiftCode: (telegramId) => {
              TELEGRAM_BOT.sendMessage(
                     telegramId,
                     "_GiftCode miễn phí đã hết, vui Lòng liên hệ bộ phận CSKH để nhận GiftCode _",
                     {
                            parse_mode: "markdown",
                            reply_markup: { remove_keyboard: true },
                     },
              );
       },
       GetOtpVerify: async (telegramId) => {
              const telegramForm = await AppUserTelegramModel.findOne({
                     where: {
                            user_id: telegramId,
                     },
                     order: [["createdAt", "DESC"]],
              });
              if (!telegramForm)
                     return TELEGRAM_BOT.sendMessage(
                            telegramId,
                            "🚀 *Tin nhắn hệ thống:*\n" +
                                   `Đây là lần đầu bạn sử dụng bot tại ${env.APP_NAME.toUpperCase()}! \n` +
                                   "Vui lòng ấn *CHIA SẺ SỐ ĐIỆN THOẠI* ở bên dưới để *LẤY MÃ OTP KÍCH HOẠT*.",
                            {
                                   parse_mode: "markdown",
                                   reply_markup: {
                                          keyboard: [
                                                 [
                                                        {
                                                               text: "CHIA SẺ SỐ ĐIỆN THOẠI",
                                                               request_contact: true,
                                                        },
                                                 ],
                                          ],
                                          resize_keyboard: true,
                                   },
                            },
                     );

              if (telegramForm) {
                     if (telegramForm.uid !== null) {
                            const user = await AppUserModel.findOne({
                                   where: { id: telegramForm.uid },
                                   attributes: ["id", "phone", "username"],
                            });
                            let username = user ? user.username : "";
                            let phoneNumber = user && user.phone_number ? "+" + user.phone_number : "này";

                            return TELEGRAM_BOT.sendMessage(
                                   telegramId,
                                   `SĐT *${phoneNumber}* đã được kích hoạt cho tài khoản *${username}*.\nTính năng này không còn khả dụng nữa.`,
                                   {
                                          parse_mode: "markdown",
                                          reply_markup: {
                                                 remove_keyboard: true,
                                          },
                                   },
                            );
                     }

                     const otpCode = UTIL.getRandomInt(10000, 99999);
                     const cacheAction = {
                            key: `app:user:otp:very_phone:${otpCode}`,
                            time: 60 * 5, // 5 phút
                     };
                     REDIS.setex(cacheAction.key, cacheAction.time, {
                            code: otpCode,
                            telegramId: telegramId,
                     });

                     return TELEGRAM_BOT.sendMessage(
                            telegramId,
                            `*MÃ OTP KÍCH HOẠT CỦA BẠN LÀ*: *${otpCode}*\nVui lòng nhập mã OTP để kích hoạt số điện thoại.\n*Lưu ý: Không chia sẻ mã OTP cho bất kỳ ai.*`,
                            {
                                   parse_mode: "markdown",
                                   reply_markup: {
                                          remove_keyboard: true,
                                   },
                            },
                     );
              }
       },
       ReceiveContact: async (telegramId, phoneNumber, message) => {
              // console.log(telegramId, phoneNumber);
              phoneNumber = phoneNumber.replace("+", "");

              const telegramForm = await AppUserTelegramModel.findOne({
                     where: {
                            user_id: telegramId,
                            phone_number: phoneNumber,
                     },
                     order: [["createdAt", "DESC"]],
              });

              const otpCode = UTIL.getRandomInt(10000, 99999);

              const cacheAction = {
                     key: `app:user:otp:very_phone:${otpCode}`,
                     time: 60 * 5, // 5 phút
              };
              REDIS.setex(cacheAction.key, cacheAction.time, {
                     code: otpCode,
                     phone: phoneNumber,
                     telegramId: telegramId,
              });

              if (!telegramForm) {
                     const createTelegramForm = await AppUserTelegramModel.create({
                            user_id: telegramId,
                            name: message?.from?.first_name || "",
                            username: message?.from?.username || "",
                            language_code: message?.from?.language_code || "",
                            phone_number: phoneNumber || "",
                     });

                     if (createTelegramForm)
                            return TELEGRAM_BOT.sendMessage(
                                   telegramId,
                                   `*MÃ OTP KÍCH HOẠT CỦA BẠN LÀ*: *${otpCode}*\nVui lòng nhập mã OTP để kích hoạt số điện thoại.\n*Lưu ý: Không chia sẻ mã OTP cho bất kỳ ai.*`,
                                   {
                                          parse_mode: "markdown",
                                          reply_markup: {
                                                 remove_keyboard: true,
                                          },
                                   },
                            );
              }
       },
       RequestContact: async (telegramId) => {
              // console.log(telegramId);
              const lockAction = {
                     key: `app:user:telegram:request_contact:${telegramId}`,
                     time: 3000, // ms
              };

              const actionHandle = await ActionLocker.lockAndRun(
                     lockAction.key,
                     async () => {
                            const telegramForm = await AppUserTelegramModel.findOne({
                                   where: { user_id: telegramId },
                                   order: [["createdAt", "DESC"]],
                            });

                            // chưa từng chat
                            if (!telegramForm)
                                   return TELEGRAM_BOT.sendMessage(
                                          telegramId,
                                          "🚀 *Tin nhắn hệ thống:*\n" +
                                                 `Đây là lần đầu bạn sử dụng bot tại ${env.APP_NAME.toUpperCase()}! \n` +
                                                 "Vui lòng ấn *CHIA SẺ SỐ ĐIỆN THOẠI* ở bên dưới để *LẤY MÃ OTP KÍCH HOẠT*.",
                                          {
                                                 parse_mode: "markdown",
                                                 reply_markup: {
                                                        keyboard: [
                                                               [
                                                                      {
                                                                             text: "CHIA SẺ SỐ ĐIỆN THOẠI",
                                                                             request_contact: true,
                                                                      },
                                                               ],
                                                        ],
                                                        resize_keyboard: true,
                                                 },
                                          },
                                   );

                            // đã chat
                            if (telegramForm)
                                   return TELEGRAM_BOT.sendMessage(
                                          telegramId,
                                          "📃 *HƯỚNG DẪN SỬ DỤNG BOT*" +
                                                 "\n" +
                                                 "Bạn vui lòng nhập các lệnh dưới tương ứng với chức năng của bot:" +
                                                 "\n" +
                                                 // '*OTP*: Để lấy mã OTP.',
                                                 "*OTP*: để lấy mã OTP kích hoạt số điện thoại.",
                                          {
                                                 parse_mode: "markdown",
                                                 reply_markup: {
                                                        remove_keyboard: true,
                                                 },
                                          },
                                   );
                     },
                     lockAction.time,
                     false,
              ); // Lock 300ms

              if (!actionHandle)
                     return TELEGRAM_BOT.sendMessage(
                            telegramId,
                            "⚡️Bạn đang thao tác quá nhanh, vui lòng thao tác chậm hơn!",
                            {
                                   parse_mode: "markdown",
                                   reply_markup: { remove_keyboard: true },
                            },
                     );
       },
};

const handleCommand = (message) => {
       const content = void 0 != message.text ? message.text.trim().toLowerCase() : "";
       const commands = {
              otp: () => TelegramBot_Controller.GetOtpVerify(message.from.id),
              // otp: () => TelegramBot_Controller.ReceiveOtp(message.from.id),
              giftcode: () => TelegramBot_Controller.ReceiveGiftCode(message.from.id),
       };

       // Check for specific commands and execute
       if (commands[content]) {
              commands[content]();
       } else if (message.contact) {
              TelegramBot_Controller.ReceiveContact(message.from.id, message.contact.phone_number, message);
       } else {
              TelegramBot_Controller.RequestContact(message.from.id);
       }
};

module.exports = (req, res) => {
       try {
              validateWebhookBody(req.body);
              const message = req.body.message;
              // Handle the received message
              handleCommand(message);

              return res.status(200).json({
                     status: true,
                     message: "success",
              });
       } catch (error) {
              console.error(error.message);
              return res.status(400).send({
                     status: false,
                     message: error.message,
              });
       }
};
