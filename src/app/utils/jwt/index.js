const jwt = require("jsonwebtoken");
const { JWT_SCRET_KEY, JWT_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN } = require("@Configs/env");

module.exports = {
       CreateToken: (payload) => {
              try {
                     return jwt.sign(payload, JWT_SCRET_KEY, {
                            expiresIn: JWT_EXPIRES_IN,
                     });
              } catch (err) {
                     return null;
              }
       },
       CreateRefreshToken: (payload) => {
              try {
                     return jwt.sign(payload, JWT_SCRET_KEY, {
                            expiresIn: JWT_REFRESH_EXPIRES_IN,
                     });
              } catch (err) {
                     return null;
              }
       },
       VerifyToken: (token) => {
              try {
                     return jwt.verify(token, JWT_SCRET_KEY);
              } catch (err) {
                     return null;
              }
       },
};
