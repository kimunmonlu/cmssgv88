require("module-alias/register");

require("@Loaders/db.connection");

const { GameApiProductListModel } = require("@Models/game_api/config/product_config.model");

const dataExample = require("../example_data/production.json");

async function importProduct() {
       for (const product of dataExample) {
              const productData = {
                     product_api: "API_1",
                     product_name: product.product_title,
                     product_code: product.product_name.toUpperCase(),
                     product_type: product.product_code,
                     product_mode: 1,
                     product_currency: product.currency,
                     description: product.product_title,
                     status: product.status,
              };
              const check = await GameApiProductListModel.findOne({
                     where: {
                            product_code: productData.product_code,
                     },
              });
              if (check) continue;
              try {
                     await GameApiProductListModel.create(productData);
              } catch (e) {
                     console.log(e);
              }
       }
       console.log("success");
}

importProduct();
