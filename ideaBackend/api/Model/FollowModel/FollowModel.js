module.exports = (sequelize, DataTypes) => {
    const Follow = sequelize.define('follows', {
        followerId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'follower_id'
        },
        followingId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'following_id'
        }
    }, {
        underscored: true,
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['follower_id', 'following_id']
            }
        ]
    });

    return Follow;
};
