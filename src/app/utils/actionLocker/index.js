/**
 * 🔐 KeyLocker – Bộ khóa hành động dồn dập - spam trên RAM đơn giản chống thao tác trùng lặp / race condition
 * -------------------------------------------------------------
 * Mục đích:
 *   - Dùng để khóa tạm thời 1 "key" logic (ví dụ: user ID, room, trò chơi, v.v)
 *   - Tránh xử lý trùng lặp khi thao tác diễn ra liên tục (như đặt cược, hoàn tiền)
 *   - Không phụ thuộc Redis, hoạt động hoàn toàn trong RAM
 *
 * Ưu điểm:
 *   - Truy cập siêu nhanh (O(1))
 *   - Có thể áp dụng cho nhiều trò chơi bằng cách thay đổi key logic
 *   - Tự động hết hạn sau TTL (mili giây)
 *
 * Cách dùng:
 *   const KeyLocker = require('./KeyLocker');
 *   const lockKey = `xocdia:${roomCode}:user:${socket.UID}`;
 *
 *   const ok = await KeyLocker.lockAndRun(lockKey, async () => {
 *     // Xử lý logic đặt cược
 *   }, 200);
 *
 *   if (!ok) {
 *     return socket.red(...); // Bị khóa do thao tác quá nhanh
 *   }
 *
 * // Mở khóa người chơi bị stuck
 * KeyLocker.unlock(`xocdia:room123:user:502`);
 * // In ra danh sách đang bị khóa (debug admin)
 * KeyLocker.debug();
 */

const locks = new Map();

/**
 * Kiểm tra xem key có đang bị khóa không
 * @param {string} key
 * @returns {boolean}
 */
function isLocked(key) {
       const now = Date.now();
       return locks.has(key) && locks.get(key) > now;
}

/**
 * Khóa key trong thời gian TTL (mili giây)
 * @param {string} key
 * @param {number} ttl
 */
function lock(key, ttl = 300) {
       const expireAt = Date.now() + ttl;
       locks.set(key, expireAt);
}

/**
 * Mở khóa key thủ công
 * @param {string} key
 */
function unlock(key) {
       locks.delete(key);
}

/**
 * Thực thi logic async nếu chưa bị khóa, và tự khóa trong TTL
 * @param {string} key
 * @param {function} fn
 * @param {number} ttl
 * @returns {Promise<boolean>}
 */
async function lockAndRun(key, fn, ttl = 300, autoUnlock = true) {
       if (isLocked(key)) return false;
       lock(key, ttl);

       try {
              await fn();
       } catch (err) {
              throw err;
       }

       if (autoUnlock) unlock(key); // 🧠 Unlock ngay nếu yêu cầu

       return true;
}

/**
 * Hiển thị tất cả key đang bị lock (dành cho debug)
 */
function debug() {
       const now = Date.now();
       console.log(`🔒 KeyLocker đang giữ ${locks.size} khóa:`);
       for (const [key, expire] of locks.entries()) {
              const msLeft = expire - now;
              if (msLeft > 0) {
                     console.log(`  - ${key} (còn lại ${msLeft}ms)`);
              }
       }
}

module.exports = {
       isLocked,
       lock,
       unlock,
       lockAndRun,
       debug,
};
