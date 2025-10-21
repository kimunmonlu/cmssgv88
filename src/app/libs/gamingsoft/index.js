/*
 * Module TCGAMING API (Updated from GamingSoft)
 * DESCRIPTION: tương tác với các api của TCGAMING
 * DOCUMENT: https://doc.tc-gaming.com/
 * AUTHOR: Kunkeyr - Vu Duy Luc
 * GITHUB: https://github.com/kunkey
 */

const axios = require("axios");
const qs = require("qs");
const crypto = require('crypto');

class GsService {
       constructor(config) {
              // Handle config format from database (API_1 object)
              let actualConfig = config;
              if (config && config.API_1) {
                     actualConfig = config.API_1;
              }

              // Map camelCase to snake_case for compatibility
              const finalConfig = {
                     operator_url: actualConfig.url || actualConfig.operator_url,
                     merchant_code: actualConfig.merchantCode || actualConfig.merchant_code,
                     des_key: actualConfig.desKey || actualConfig.des_key,
                     sign_key: actualConfig.signKey || actualConfig.sign_key,
                     currency: actualConfig.currency,
                     language: actualConfig.language
              };

              if (!finalConfig || !finalConfig.merchant_code || !finalConfig.des_key || !finalConfig.sign_key) {
                     console.error("ERROR: Invalid config passed to GsService constructor:", finalConfig);
                     throw new Error("Invalid config: merchant_code, des_key, and sign_key are required");
              }

              this.ApiConfig = {
                     ...finalConfig,
                     defaultPassword: "123123123Aa",
              };
              this.RequestTimeOut = 10; // seconds
       }

       // CREATE/REGISTER PLAYER API
       async createUser(username, password) {
              return await this.postAPI({
                     username,
                     password,
                     currency: this.ApiConfig.currency,
                     method: "cm"
              });
       }

       // UPDATE PASSWORD API
       async updatePassword(username, password) {
              return await this.postAPI({
                     username,
                     password,
                     currency: this.ApiConfig.currency,
                     method: "up"
              });
       }

       // GET BALANCE API
       async getBalance(username, product_type) {
              return await this.postAPI({
                     username,
                     product_type,
                     method: "gb"
              });
       }

       // USER FUND TRANSFER API
       async userTransfer(username, product_type, fund_type, amount, reference_no) {
              return await this.postAPI({
                     username,
                     product_type,
                     fund_type,
                     amount,
                     reference_no,
                     method: "ft"
              });
       }

       // RESET USER BALANCE TO ZERO AND RETURN THE POINTS TO THE PROVIDER
       async userFullTransfer(username, product_type, reference_no) {
              return await this.postAPI({
                     username,
                     product_type,
                     reference_no,
                     method: "ftoa"
              });
       }

       // CHECK TRANSACTION STATUS API
       async checkTransfer(product_type, ref_no) {
              return await this.postAPI({
                     product_type,
                     ref_no,
                     method: "cs"
              });
       }

       // LAUNCH GAME API
       async getLaunchGame(username, product_type, game_mode, game_code, platform) {
              return await this.postAPI({
                     username,
                     product_type,
                     game_mode,
                     game_code,
                     platform,
                     language: this.ApiConfig.language,
                     method: "lg"
              });
       }

       // GAME LIST API
       async getGameList(product_type, platform, client_type, game_type) {
              try {
                     const gameListData = await this.postAPI({
                            product_type,
                            platform,
                            client_type,
                            game_type,
                            page: 1,
                            page_size: 1000,
                            method: "tgl"
                     });

                     if (gameListData.status == 0) {
                            if (gameListData.games !== null) {
                                   const listData = [];
                                   gameListData.games.forEach((item) => {
                                          let gameItem = item;
                                          gameItem.icon = `https://images.b51613.com:42666/TCG_GAME_ICONS/${gameItem.productCode}/${gameItem.tcgGameCode}.png`;
                                          listData.push(gameItem);
                                   });
                                   return {
                                          status: 0,
                                          games: listData,
                                          error_desc: null
                                   }
                            } else {
                                   return {
                                          status: 1,
                                          games: [],
                                          error_desc: null
                                   }
                            }
                     } else {
                            return gameListData;
                     }
              } catch (e) {
                     console.log(e);
                     return {
                            status: 1,
                            games: [],
                            error_desc: e.message
                     }
              }
       }

       // PLAYER GAME RANK API
       async getGameRank(product_type, game_category, game_code, start_date, end_date, count) {
              return await this.postAPI({
                     product_type,
                     game_category,
                     game_code,
                     start_date,
                     end_date,
                     count,
                     method: "pgr"
              });
       }

       // GET RNG BET DETAILS
       async getBetDetails(batch_name, page) {
              return await this.postAPI({
                     batch_name,
                     page,
                     method: "bd"
              });
       }

       // GET RNG BET DETAILS BY MEMBER
       async getBetDetailsMember(username, start_date, end_date, page) {
              return await this.postAPI({
                     username,
                     start_date,
                     end_date,
                     page,
                     method: "bdm"
              });
       }

       // post data to tcgaming
       async postAPI(dataParams) {
              try {
                     const hashData = await this.hashParams(dataParams);
                     const post = await axios({
                            method: "post",
                            url: this.ApiConfig.operator_url,
                            timeout: 1000 * this.RequestTimeOut,
                            headers: {
                                   "Content-Type": "application/x-www-form-urlencoded"
                            },
                            data: qs.stringify({
                                   merchant_code: this.ApiConfig.merchant_code,
                                   params: hashData.params,
                                   sign: hashData.sign
                            })
                     });
                     console.log({
                            method: "post",
                            url: this.ApiConfig.operator_url,
                            timeout: 1000 * this.RequestTimeOut,
                            headers: {
                                   "Content-Type": "application/x-www-form-urlencoded"
                            },
                            data: qs.stringify({
                                   merchant_code: this.ApiConfig.merchant_code,
                                   params: hashData.params,
                                   sign: hashData.sign
                            })
                     },'=>', post.data);
                     return post.data;
              } catch (e) {
                     console.log(`TCG MerchantCode "${this.ApiConfig.merchant_code}" => Error Post API: ${e.message}`);
                     return { status: 1, error_desc: e.message };
              }
       }

       // create sign hash string
       async hashParams(params) {
              try {
                     // Use legacy OpenSSL provider for DES encryption
                     const cipher = crypto.createCipheriv('des-ecb', Buffer.from(this.ApiConfig.des_key, 'utf8'), null);
                     cipher.setAutoPadding(false);

                     var padded = this.pkcs5Pad(JSON.stringify(params), 8);
                     var encryptedParams = cipher.update(padded, 'utf8', 'base64');
                     encryptedParams += cipher.final('base64');

                     return {
                            params: encryptedParams,
                            sign: crypto.createHash('sha256').update(encryptedParams + this.ApiConfig.sign_key).digest('hex')
                     }
              } catch (error) {
                     console.log("Hash params error:", error.message);
                     throw error;
              }
       }

       pkcs5Pad(text, blocksize) {
              const pad = blocksize - (text.length % blocksize);
              return text + String.fromCharCode(pad).repeat(pad);
       }

       // Legacy GamingSoft methods (for compatibility)
       async getProductsAvailable(query = {}) {
              console.log("getProductsAvailable: This method is deprecated, use getGameList instead");
              return { status: 1, error_desc: "Method deprecated" };
       }

       async getLaunchLobbyGame(currency, member_account, back_url = "https://google.com") {
              console.log("getLaunchLobbyGame: This method is deprecated");
              return { status: 1, error_desc: "Method deprecated" };
       }
}

module.exports = GsService;
