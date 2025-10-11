"use strict";

const redis = require("redis");
const { REDIS_HOST, REDIS_PORT, REDIS_PASSWORD } = require("@Env");

// console.log({ REDIS_HOST, REDIS_PORT, REDIS_PASSWORD });

const redisInstance = new Array();


redisInstance[0] = redis.createClient({
       socket: { host: REDIS_HOST, port: Number(REDIS_PORT) },
       password: REDIS_PASSWORD,
       username: "",
});
redisInstance[1] = redisInstance[0].duplicate();

/****
 * redisInstance item 0 is the Primary Storage
 * redisInstance item 0 is Publisher
 * redisInstance item 1 is Subscriber
 */

Promise.all(redisInstance.map((Instance) => Instance.connect()))
       .then(() => {
              console.log("\x1b[32m%s\x1b[0m", `>>> Connected Redis Service!`);
       })
       .catch((error) => {
              console.log(`>>> Redis : ${error}`);
       });

module.exports = {
       Instance: redisInstance,
       InstanceRoot: redisInstance[0],
       InstancePusher: redisInstance[0],
       InstanceSubcriber: redisInstance[1],

       encode: (data) => JSON.stringify(data),
       decode: (data) => JSON.parse(data),

       set: async (key, value) => {
              await redisInstance[0].set(key, JSON.stringify(value));
       },

       // ✅ Đúng chuẩn node-redis v4: dùng 'EX' thay vì setex()
       setex: async (key, time, value) => {
              await redisInstance[0].set(key, JSON.stringify(value), {
                     EX: time,
              });
       },

       get: async (key) => {
              const data = await redisInstance[0].get(key);
              return data ? JSON.parse(data) : null;
       },

       delete: async (key) => {
              await redisInstance[0].del(key);
       },

       // ✅ Chống spam bằng set NX + EX
       checkSpam: async (keyCheck, action = "default", timeout = 3) => {
              const key = `anti_spam:${keyCheck}:${action}`;
              const result = await redisInstance[0].set(key, "1", {
                     EX: timeout,
                     NX: true,
              });
              return result === "OK";
       },
};
