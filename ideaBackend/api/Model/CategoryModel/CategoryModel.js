'use strict';

// ✅ Fix: sequelize aur DataTypes dono params chahiye — index.js se dono pass hote hain
module.exports = (sequelize, DataTypes) => {
    const Category = sequelize.define('Category', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: true,
                len: [2, 100]
            }
        },
        slug: {
            // e.g. "Web Development" → "web-development"
            type: DataTypes.STRING(120),
            allowNull: false,
            unique: true
        },
        emoji: {
            type: DataTypes.STRING(10),
            allowNull: true,
            defaultValue: '📁'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        color: {
            type: DataTypes.STRING(30),
            allowNull: true,
            defaultValue: '#3B82F6'
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        },
        post_count: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        sort_order: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'Categories',
        timestamps: true,
        underscored: true,
        indexes: [
            { fields: ['slug'] },
            { fields: ['is_active'] },
            { fields: ['sort_order'] }
        ]
    });

    // ✅ Association index.js mein set hoti hai — yahan zaroorat nahi
    // Lekin agar associate pattern use karna ho to:
    // Category.associate = (models) => {
    //     Category.hasMany(models.Post, { foreignKey: 'categoryId', as: 'posts' });
    // };

    return Category;
};