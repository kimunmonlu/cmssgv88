// Docs: null
const axios = require("axios");
const FormData = require("form-data");
const storageConfig = require("@Configs/lib/storage/config");

class Storage {
       constructor() {
              this.config = storageConfig;
       }
       async upload(file = null, folder = null) {
              try {
                     if (!file || !folder) return;

                     let data = new FormData();
                     data.append("file", require("fs").createReadStream(file));
                     data.append("folder", folder);
                     const request = await axios.request({
                            method: "post",
                            maxBodyLength: Infinity,
                            url: this.config.URL,
                            headers: {
                                   ...data.getHeaders(),
                            },
                            data: data,
                     });
                     return request.data;
              } catch (e) {
                     console.log(e);
                     return e;
              }
       }
}

module.exports = new Storage();
