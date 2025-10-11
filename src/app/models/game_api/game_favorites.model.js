const sequelize = require("@Databases/mysql");
const { Model, DataTypes } = require("sequelize");
const GameApiContanst = require("@Utils/contanst/game_api");

class GameApiUserFavoriteModel extends Model {
       /*** TABLE NAME ***/
       static TABLE_NAME = "game_api_user_favorites";

       static scopes = {};
}

const defineParams = {
       id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
       uid: { type: DataTypes.INTEGER, allowNull: false },
       game_code: { type: DataTypes.STRING, allowNull: false },
       product_type: { type: DataTypes.STRING, allowNull: false },
       createdAt: { type: DataTypes.DATE },
       updatedAt: { type: DataTypes.DATE },
       deletedAt: { type: DataTypes.DATE },
};

GameApiUserFavoriteModel.init(defineParams, {
       paranoid: true,
       indexes: [
              {
                     unique: true,
                     fields: ["uid", "game_code", "product_type"],
              },
       ],
       tableName: GameApiUserFavoriteModel.TABLE_NAME,
       updatedAt: "updatedAt",
       createdAt: "createdAt",
       deletedAt: "deletedAt",
       scopes: GameApiUserFavoriteModel.scopes,
       sequelize,
});

GameApiUserFavoriteModel.addFavorite = async (uid = null, game_code = null, product_type = null) => {
       if (!uid || !game_code || !product_type) return null;
       const api = await GameApiUserFavoriteModel.create({
              uid,
              game_code,
              product_type,
       });
       return api;
};

GameApiUserFavoriteModel.removeFavorite = async (uid = null, game_code = null, product_type = null) => {
       if (!uid || !game_code || !product_type) return null;
       const api = await GameApiUserFavoriteModel.destroy({
              where: { uid, game_code, product_type },
              force: true,
       });
       return api;
};

module.exports = {
       GameApiUserFavoriteModel,
};
