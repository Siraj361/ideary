module.exports = (sequelize, DataTypes) => {
    const Comment = sequelize.define('comments', {
        postId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'post_id'
        },
        authorId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'author_id'
        },
        // Reply ho to asal comment ki id, warna null
        parentId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            field: 'parent_id'
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        likes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        }
    }, {
        underscored: true
    });

    return Comment;
};
