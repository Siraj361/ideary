const { Op } = require('sequelize');
const db = require('../../Model/index.js');
const { emitToUser } = require('../../Helper/socket.js');

const Notification = db.Notification;

const toId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

const serverError = (res, name, err) => {
    console.error(`${name} error:`, err);
    return res.status(500).json({ error: 'Internal Server Error' });
};

// GET /api/notifications?before=<id>
const getNotifications = async (req, res) => {
    try {
        const limit = Math.min(toId(req.query.limit) || 20, 50);
        const before = toId(req.query.before);
        const where = { userId: req.decodedToken.user_id };
        if (before) where.id = { [Op.lt]: before };

        const rows = await Notification.findAll({
            where,
            include: [
                { model: db.User, as: 'actor', attributes: ['id', 'username', 'avatar', 'is_online'] },
                { model: db.Post, as: 'post', attributes: ['id', 'title', 'content', 'image'] }
            ],
            order: [['id', 'DESC']],
            limit: limit + 1 // ek zyada, taake pata chale aur hain ya nahi
        });

        return res.status(200).json({ data: rows.slice(0, limit), hasMore: rows.length > limit });
    } catch (err) {
        return serverError(res, 'getNotifications', err);
    }
};

// GET /api/notifications/unread-count
const getUnreadCount = async (req, res) => {
    try {
        const unread = await Notification.count({
            where: { userId: req.decodedToken.user_id, is_read: false }
        });
        return res.status(200).json({ unread });
    } catch (err) {
        return serverError(res, 'getUnreadCount', err);
    }
};

// PUT /api/notifications/read   { upTo: <id> }  sirf wohi jo user ne dekh li hain
const markRead = async (req, res) => {
    try {
        const userId = req.decodedToken.user_id;
        const upTo = toId(req.body?.upTo);
        if (!upTo) return res.status(400).json({ error: 'upTo required hai' });

        const [updated] = await Notification.update(
            { is_read: true },
            { where: { userId, is_read: false, id: { [Op.lte]: upTo } } }
        );
        if (updated) emitToUser(userId, 'notifications:read');
        return res.status(200).json({ updated });
    } catch (err) {
        return serverError(res, 'markRead', err);
    }
};

module.exports = { getNotifications, getUnreadCount, markRead };
