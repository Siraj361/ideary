'use strict';

module.exports = (sequelize, DataTypes) => {
    const Post = sequelize.define('posts', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        type: {
            type: DataTypes.ENUM('idea', 'article'),
            allowNull: false,
            defaultValue: 'idea'
        },
        title: {
            type: DataTypes.STRING,
            allowNull: true
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        // Photo ka path, maslan uploads/posts/abc.jpg
        image: {
            type: DataTypes.STRING,
            allowNull: true
        },
        // ✅ Category foreign key
        categoryId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            field: 'category_id',
            references: {
                model: 'Categories',
                key: 'id'
            },
            onUpdate: 'CASCADE',
            onDelete: 'SET NULL'
        },
        authorId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            field: 'author_id'
        },
        likes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        comments_count: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        views: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        shares: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'posts',
        underscored: true,
        timestamps: true
    });

    return Post;
};