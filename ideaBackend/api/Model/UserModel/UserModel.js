module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define("users",
        {
            username: {
                type: DataTypes.STRING,
                allowNull: true
            },
            email: {
                type: DataTypes.STRING,
                allowNull: true
            },
            email_verify: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false
            },
            password: {
                type: DataTypes.STRING,
                allowNull: true
            },
            first_name: {
                type: DataTypes.STRING,
                allowNull: true
            },
            last_name: {
                type: DataTypes.STRING,
                allowNull: true
            },
            phone: {
                type: DataTypes.STRING,
                allowNull: true
            },
            nationality: {
                type: DataTypes.STRING,
                allowNull: true
            },
           avatar: {
    type: DataTypes.TEXT, // Simple TEXT use karein
    allowNull: true
},
cover_photo: {
    type: DataTypes.TEXT,
    allowNull: true
},
            bio: {
                type: DataTypes.TEXT,
                allowNull: true
            },
            is_online: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false
            },
            followers: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            following: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            privacy_settings: {
                type: DataTypes.JSON,
                allowNull: true
            },
            notification_settings: {
                type: DataTypes.JSON,
                allowNull: true
            },
            birthdate: {
                type: DataTypes.DATE,
                allowNull: true
            },
            address: {
                type: DataTypes.STRING,
                allowNull: true
            },
            country: {
                type: DataTypes.STRING,
                allowNull: true
            },
            city: {
                type: DataTypes.STRING,
                allowNull: true
            },
        
            createdAt: {
                type: DataTypes.DATE,
                allowNull: false,
                field: 'created_at'
            },
            updatedAt: {
                type: DataTypes.DATE,
                allowNull: false,
                field: 'updated_at'
            }
        });
   
    return User;
}