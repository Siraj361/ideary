const db = require('../Model/index.js');
const { emitToUser } = require('./socket.js');

// Settings page ke toggles
const SETTING_KEYS = {
    like: 'postLikes',
    comment_like: 'postLikes',
    comment: 'comments',
    reply: 'comments',
    follow: 'newFollowers'
};

// Notification fail ho to asal kaam (like / comment / follow) fail nahi hona chahiye
const addNotification = async ({ userId, actorId, type, postId = null, commentId = null }) => {
    if (userId === actorId) return;
    try {
        const user = await db.User.findByPk(userId, { attributes: ['id', 'notification_settings'] });
        if (!user || user.notification_settings?.[SETTING_KEYS[type]] === false) return;

        await db.Notification.create({ userId, actorId, type, postId, commentId });
        emitToUser(userId, 'notifications:changed');
    } catch (err) {
        console.error('addNotification error:', err);
    }
};

// Unlike / unfollow par purani notification hatao
const removeNotification = async ({ userId, actorId, type, postId = null, commentId = null }) => {
    try {
        const removed = await db.Notification.destroy({ where: { userId, actorId, type, postId, commentId } });
        if (removed) emitToUser(userId, 'notifications:changed');
    } catch (err) {
        console.error('removeNotification error:', err);
    }
};

// Post ya comment delete hone par us ki tamam notifications hatao
const removeNotificationsWhere = async (where) => {
    try {
        const rows = await db.Notification.findAll({ where, attributes: ['id', 'userId'] });
        if (!rows.length) return;
        await db.Notification.destroy({ where: { id: rows.map((row) => row.id) } });
        new Set(rows.map((row) => row.userId)).forEach((userId) => emitToUser(userId, 'notifications:changed'));
    } catch (err) {
        console.error('removeNotificationsWhere error:', err);
    }
};

module.exports = { addNotification, removeNotification, removeNotificationsWhere };
