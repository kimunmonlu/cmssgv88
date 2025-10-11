
// 1. Tìm đại lý theo uid (referral_uid trong các users), trả về id đại lý
const findAgentByUserId = (userId, data) => {
       // Duyệt qua các đại lý và tìm user có id trùng khớp
       for (let agent of data) {
              const user = agent.users.find(u => u.id === userId);
              if (user) {
                     return agent.id; // Trả về id của đại lý
              }
       }
       return null; // Không tìm thấy user
};

// 2. Tìm thông tin đại lý theo id, không bao gồm users
const findAgentById = (agentId, data) => {
       const agent = data.find(a => a.id === agentId);
       if (agent) {
              // Trả về thông tin đại lý nhưng không có users
              const { users, ...agentInfo } = agent;
              return agentInfo;
       }
       return null; // Không tìm thấy đại lý
};

// 3. Tìm thông tin người dùng theo id
const findUserById = (userId, data) => {
       for (let agent of data) {
              const user = agent.users.find(u => u.id === userId);
              if (user) {
                     return user; // Trả về thông tin người dùng
              }
       }
       return null; // Không tìm thấy user
};

// Hàm kiểm tra xem uid có nằm trong danh sách người dùng của đại lý không
const findUserUidInList = (uid, data) => {
       for (let agent of data) {
         // Kiểm tra mảng users của mỗi đại lý
         const userFound = agent.users.some(user => user.referral_uid === uid);
         if (userFound) {
           return true;  // Nếu tìm thấy thì trả về true
         }
       }
       return false;  // Nếu không tìm thấy uid trong bất kỳ đại lý nào, trả về false
     };

// Kiểm tra ví dụ với các ID
//      console.log(findAgentByUserId(659)); // Tìm đại lý theo ID người dùng (ví dụ: 659)
//      console.log(findAgentById(14));     // Tìm thông tin đại lý theo ID đại lý (ví dụ: 14)
//      console.log(findUserById(659));     // Tìm thông tin người dùng theo ID (ví dụ: 659)

module.exports = {
       findAgentByUserId,
       findAgentById,
       findUserById,
       findUserUidInList
};