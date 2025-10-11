const { CmsUserPermissionModel } = require("./perms/permission.model");
const { CmsUserModel } = require("./user/user.model");
// const { CmsLogBalanceImpactModel } = require("./logs/balance_impact.model");

// CmsLogBalanceImpactModel;

// User has many permissions
CmsUserModel.hasMany(CmsUserPermissionModel, {
       as: "permissions",
       foreignKey: "uid",
});

// Permission belongs to a user
CmsUserPermissionModel.belongsTo(CmsUserModel, {
       as: "user",
       foreignKey: "uid",
});

module.exports = {
       CmsUserModel,
       CmsUserPermissionModel,
};
