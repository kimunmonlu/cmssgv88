// const { CmsRoleListModel } = require("@Models/cms/role/role_list.model");

// module.exports = {
//     getRoleSetForNewUser: async () => {
//         return await CmsRoleListModel.findOne({ where: { is_default: true } });
//     },
//     validatePerms: (permsRequired = [], userPerms = []) => {
//         if (userPerms.length <= 0) return false;
//         let isAllowNext = true;

//         for (const permsReq of permsRequired) {
//             const userP = userPerms.find(item => item.alias === permsReq);
//             if (userP) {
//                 if (userP.allow == true) {
//                     continue;
//                 } else {
//                     isAllowNext = false;
//                     break;
//                 }
//             } else {
//                 isAllowNext = false;
//                 break;
//             }
//         };
//         return isAllowNext;
//     },
//     getRoleInfo: async (id) => {
//         return await CmsRoleListModel.findOne({ where: { id } });
//     }
// };
