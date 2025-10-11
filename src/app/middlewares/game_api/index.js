const GameApiContanst = require("@Utils/contanst/game_api/contanst");
const GameApiService = require("@Services/game_api/game_api.service");
const { GameApiConfigModel } = require("@Models/game_api/config/api_config.model");

module.exports = async (req, res, next) => {
       try {
              const { operator_code, sign, request_time } = req.body;

              if (!operator_code || !sign || !request_time)
                     return res.status(200).json({
                            code: GameApiContanst.RESPONSE.CODE.INVALID_PARAMER,
                            msg: GameApiContanst.RESPONSE.MESSAGE.INVALID_PARAMER,
                            balance: 0,
                     });

              const apiConfig = await GameApiConfigModel.getApiConfigByOperatorCode(operator_code);
              if (!apiConfig)
                     return res.status(200).json({
                            code: GameApiContanst.RESPONSE.CODE.INCORRECT_AGENT_KEY,
                            msg: GameApiContanst.RESPONSE.MESSAGE.INCORRECT_AGENT_KEY,
                            balance: 0,
                     });

              // // const apiConfig = await GameApiService.GetApiConfig(operator_code);
              // if (operator_code != "A5D1") return res.status(200).json({
              //     code: GameApiContanst.RESPONSE.CODE.INCORRECT_AGENT_KEY,
              //     msg: GameApiContanst.RESPONSE.MESSAGE.INCORRECT_AGENT_KEY,
              //     balance: 0
              // });

              next();
       } catch (e) {
              return res.status(200).json({
                     code: GameApiContanst.RESPONSE.CODE.SERVER_ERROR,
                     msg: GameApiContanst.RESPONSE.MESSAGE.SERVER_ERROR,
                     balance: 0,
              });
       }
};
