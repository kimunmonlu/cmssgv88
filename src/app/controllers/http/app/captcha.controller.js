const svgCaptcha = require("svg-captcha");
const sharp = require("sharp");

module.exports = {
       CreateCaptcha: async (req, res) => {
              // const validator = CaptchaValidator.CheckCaptcha(req.body);
              // if (!validator.stopOnFirstFailure().validate()) return res.status(200).json(RESP_DATA.ERROR(
              //     4001,
              //     "Invalid data!",
              //     validator.errors().first()
              // ));
              try {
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

                     req.session = req.session || {};
                     req.session.captcha = captcha.text;

                     try {
                            // Chuyển SVG sang PNG buffer
                            const pngBuffer = await sharp(Buffer.from(captcha.data))
                                   .resize(150, 60) // ép kích thước chuẩn (tùy chọn)
                                   .png()
                                   .toBuffer();

                            const base64 = pngBuffer.toString("base64");

                            return res.status(200).json(
                                   RESP_DATA.SUCCESS({
                                          code: captcha.text,
                                          captcha: "data:image/png;base64," + base64,
                                   }),
                            );
                     } catch (err) {
                            console.error("Captcha error:", err);
                            return res.status(200).json(RESP_DATA.ERROR(500, "Error generating captcha"));
                     }
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              }
       },
};
