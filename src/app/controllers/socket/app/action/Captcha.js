const svgCaptcha = require("svg-captcha");
const sharp = require("sharp");

module.exports = {
       onData: async (socket, data) => {
              if (!data.type)
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Invalid data post!",
                                   },
                            }),
                     );

              // Tự chọn mã Captcha
              const text = String(Math.floor(10000 + Math.random() * 90000));

              const options = {
                     noise: 2,
                     color: false,
                     background: "#f0f0f0",
                     width: 150,
                     height: 60,
                     fontSize: 60,
              };
              const captcha = svgCaptcha.create(options);
              captcha.text = text;
              captcha.data = svgCaptcha(text, options);
              socket.captcha = captcha.text;

              try {
                     // Chuyển SVG sang PNG buffer
                     const pngBuffer = await sharp(Buffer.from(captcha.data))
                            .resize(150, 60) // ép kích thước chuẩn (tùy chọn)
                            .png()
                            .toBuffer();

                     const base64 = pngBuffer.toString("base64");

                     return socket.red({
                            event: SOCKET_EVENT.CAPTCHA,
                            data: {
                                   type: data.type,
                                   image_data: "data:image/png;base64," + base64,
                            },
                     });
              } catch (err) {
                     console.error("Captcha error:", err);
                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "error",
                                          message: "Error generating captcha",
                                   },
                            }),
                     );
              }

              // console.log(socket);
       },
};
