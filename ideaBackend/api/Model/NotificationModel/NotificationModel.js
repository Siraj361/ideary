const TYPES = ['like', 'comment', 'follow', 'reply', 'comment_like'];

module.exports = (sequelize, DataTypes) => {
    return sequelize.define('notifications', {
        // Jis ko notification milni hai
        userId:  { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
        // Jis ne like / comment / follow kiya
        actorId: { type: DataTypes.INTEGER, allowNull: false, field: 'actor_id' },
        type:    { type: DataTypes.ENUM(...TYPES), allowNull: false },
        postId:  { type: DataTypes.INTEGER, allowNull: true, field: 'post_id' },
        commentId: { type: DataTypes.INTEGER, allowNull: true, field: 'comment_id' },
        is_read: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
    }, {
        underscored: true,
        updatedAt: false,
        indexes: [{ fields: ['user_id', 'is_read'] }]
    });
};

module.exports.TYPES = TYPES;
