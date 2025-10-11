const { AppLogLoginModel } = require("@Models/app/log_login/log_login.model");
const UAParser = require('ua-parser-js');
const getClientIP = (req) => {
    let clientIp = null;

    if (req.headers["x-forwarded-for"]) {
        const forwarded = req.headers["x-forwarded-for"];
        const ips = forwarded.split(",").map(ip => ip.trim());
        clientIp = ips[0];
    }
//     else if (req.headers["x-real-ip"]) {
//         clientIp = req.headers["x-real-ip"];
//     }
//     else if (req.ip) {
//         clientIp = req.ip;
//     }
    else {
        clientIp =
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            req.connection?.socket?.remoteAddress;
    }

    if (!clientIp) {
        return "Unknown";
    }

    return clientIp.replace(/^::ffff:/, "");
};

const createLoginLog = async (uid, req) => {
    try {
        const userAgent = req.headers["user-agent"] || "";
        const ip = getClientIP(req);
        const parser = new UAParser(userAgent);
        const result = parser.getResult();
        const os = `${result.os.name || 'Unknown'} ${result.os.version || ''}`.trim();
        const browser = `${result.browser.name || 'Unknown'} ${result.browser.version || ''}`.trim();
        const device = result.device.vendor
            ? `${result.device.vendor} ${result.device.model}`.trim()
            : (result.device.type || 'Desktop');
        const logData = {
            uid,
            ip,
            os,
            browser,
            device,
            user_agent: userAgent,
        };

        const log = await AppLogLoginModel.createLog(logData);
        return log;
    } catch (error) {
        console.error("Error creating login log:", error);
        throw error;
    }
};

const getLoginHistory = async (uid, limit = 10) => {
       try {
              const logs = await AppLogLoginModel.findByUserId(uid, limit);
              return logs;
       } catch (error) {
              console.error("Error getting login history:", error);
              throw error;
       }
};
const getLoginHistoryByIP = async (ip, limit = 10) => {
       try {
              const logs = await AppLogLoginModel.findByIP(ip, limit);
              return logs;
       } catch (error) {
              console.error("Error getting login history by IP:", error);
              throw error;
       }
};

const getLoginHistoryWithUserInfo = async (uid, limit = 10) => {
       try {
              const { AppUserModel } = require("@Models/app/user/user.model");

              const logs = await AppLogLoginModel.findAll({
                     where: { uid },
                     include: [
                            {
                                   model: AppUserModel,
                                   as: "userInfo",
                                   attributes: ["id", "username", "name", "nickname"],
                            },
                     ],
                     order: [["createdAt", "DESC"]],
                     limit,
              });

              return logs;
       } catch (error) {
              console.error("Error getting login history with user info:", error);
              throw error;
       }
};

module.exports = {
       createLoginLog,
       getLoginHistory,
       getLoginHistoryByIP,
       getLoginHistoryWithUserInfo,
};

