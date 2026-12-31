// sync() sirf nayi tables banata hai, purani tables mein naye columns nahi dalta.
// Ye function wo columns khud dalta hai. Baar baar chalna safe hai, data ko nahi chherta.
module.exports = async (sequelize, DataTypes, notificationTypes) => {
    const queryInterface = sequelize.getQueryInterface();

    const posts = await queryInterface.describeTable('posts');
    if (!posts.image) {
        await queryInterface.addColumn('posts', 'image', {
            type: DataTypes.STRING,
            allowNull: true
        });
    }

    const comments = await queryInterface.describeTable('comments');
    if (!comments.parent_id) {
        await queryInterface.addColumn('comments', 'parent_id', {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: 'comments', key: 'id' },
            onDelete: 'CASCADE'
        });
    }

    const notifications = await queryInterface.describeTable('notifications');
    if (!notifications.comment_id) {
        await queryInterface.addColumn('notifications', 'comment_id', {
            type: DataTypes.INTEGER,
            allowNull: true
        });
    }
    const currentTypes = notifications.type.type.toLowerCase();
    if (notificationTypes.some((type) => !currentTypes.includes(`'${type}'`))) {
        await queryInterface.changeColumn('notifications', 'type', {
            type: DataTypes.ENUM(...notificationTypes),
            allowNull: false
        });
    }
};
