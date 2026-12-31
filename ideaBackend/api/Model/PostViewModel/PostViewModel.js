// Ek shakhs ka ek post par ek hi view (unique index).
// viewer: login user "u:12", guest "g:<browser id>"
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('post_views', {
        postId: { type: DataTypes.INTEGER, allowNull: false, field: 'post_id' },
        viewer: { type: DataTypes.STRING(64), allowNull: false }
    }, {
        underscored: true,
        updatedAt: false,
        indexes: [{ unique: true, fields: ['post_id', 'viewer'] }]
    });
};
