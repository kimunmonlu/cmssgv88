const QRCode = require("qrcode");

// Hàm tạo mã QR và trả về base64 image hoặc lưu vào file
module.exports = async (data, save = false, filePath = null) => {
       try {
              // Tạo QR code và trả về mã base64
              const url = await QRCode.toDataURL(data, { type: "image/png" });
              // Nếu yêu cầu lưu hình ảnh vào file
              if (save) {
                     if (filePath) {
                            const fs = require("fs");
                            // Lưu trực tiếp hình ảnh base64 vào file PNG
                            const base64Data = url.replace(/^data:image\/png;base64,/, "");
                            fs.writeFileSync(filePath, base64Data, "base64");
                     } else {
                            // Nếu không có đường dẫn file, sẽ lưu vào file mặc định
                            fs.writeFileSync("qr_image.png", url.replace(/^data:image\/png;base64,/, ""), "base64");
                     }
              }
              // Trả về mã base64
              return url;
       } catch (err) {
              console.log("Qrcode Generate error: " + err);
              return null;
       }
};
