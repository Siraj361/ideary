// Ek user ek comment ko sirf ek baar like kar sakta hai (unique index)
module.exports = (sequelize, DataTypes) => {
    return sequelize.define('comment_likes', {
        commentId: { type: DataTypes.INTEGER, allowNull: false, field: 'comment_id' },
        userId:    { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' }
    }, {
        underscored: true,
        updatedAt: false,
        indexes: [{ unique: true, fields: ['comment_id', 'user_id'] }]
    });
};
