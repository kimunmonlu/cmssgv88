const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");

class CmsUserPermissionModel extends Model {
       static TABLE_NAME = "cms_user_permissions";
       static scopes = {};
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       position: { type: DataTypes.STRING, allowNull: false },
       allow: {
              type: DataTypes.BOOLEAN,
              allowNull: false,
              defaultValue: false,
       },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

CmsUserPermissionModel.init(defineParams, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["uid", "position"],
              },
       ],
       tableName: "cms_user_permissions",
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: CmsUserPermissionModel.scopes,
       sequelize,
});

CmsUserPermissionModel.findAllByUID = async (userId) => {
       const user = await CmsUserPermissionModel.findAll({
              where: { uid: userId },
       });
       if (user == null) {
              return null;
       } else {
              return user;
       }
};

CmsUserPermissionModel.findPerm = async (userId, position) => {
       const user = await CmsUserPermissionModel.findAll({
              where: { uid: userId, position },
       });
       if (user == null) {
              return null;
       } else {
              return user;
       }
};

module.exports = {
       CmsUserPermissionModel,
};
