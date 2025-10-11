module.exports = function (event = null, dataResp = {}, errMessage = null) {
       return {
              event,
              data: dataResp,
              error_message: errMessage,
       };
};
