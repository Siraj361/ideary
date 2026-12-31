// Ek user ek post ko sirf ek baar like kar sakta hai (unique index)
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('post_likes', {
        postId: { type: DataTypes.INTEGER, allowNull: false, field: 'post_id' },
        userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' }
    }, {
        underscored: true,
        updatedAt: false,
        indexes: [{ unique: true, fields: ['post_id', 'user_id'] }]
    });
};
