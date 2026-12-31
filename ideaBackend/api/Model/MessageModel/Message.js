module.exports = (sequelize, DataTypes) => {
    const Message = sequelize.define("messages", {
        sender_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        receiver_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        media_url: {
            type: DataTypes.TEXT,
            allowNull: true  // image/video bhi bhej sakte hain
        },
        message_type: {
            type: DataTypes.ENUM('text', 'image', 'video', 'file'),
            defaultValue: 'text'
        },
        is_read: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        is_deleted_by_sender: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        is_deleted_by_receiver: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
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

    return Message;
};