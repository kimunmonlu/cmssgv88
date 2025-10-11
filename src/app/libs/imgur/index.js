// Docs: https://apidocs.imgur.com
const fs = require("fs");
const { ImgurClient } = require("imgur");
const imgurConfig = require("@Configs/lib/imgur/config");

class Imgur {
       constructor() {
              this.client = new ImgurClient(imgurConfig);
       }
       // upload multiple images via fs.createReadStream (node)
       async uploadStream(filepath) {
              const response = await this.client.upload({
                     image: fs.createReadStream(filepath),
                     type: "stream",
              });
              return response.data;
       }
       // upload image via url
       async uploadFromUrl(imageUrl, title, description) {
              const response = await this.client.upload({
                     image: imageUrl,
                     title,
                     description,
              });
              return response.data;
       }
}

module.exports = new Imgur();
