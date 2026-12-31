const db = require('../../Model/index.js');
const Message = db.Message;
const User = db.User;
const { Op } = require('sequelize');
const { emitToUser } = require('../../Helper/socket.js');

const MESSAGE_TYPES = ['text', 'image', 'video', 'file'];
const MAX_MESSAGE_LENGTH = 5000;
const USER_FIELDS = ['id', 'username', 'avatar', 'is_online'];

const toId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

const serverError = (res, name, err) => {
    console.error(`${name} Error:`, err);
    return res.status(500).json({ error: 'Internal Server Error' });
};

// userId ke bheje hue unread messages ko read karo, aur dono taraf batao
const markConversationRead = async (myId, userId) => {
    const where = { sender_id: userId, receiver_id: myId, is_read: false };

    const lastReadId = await Message.max('id', { where });
    if (!lastReadId) return 0;

    const [updated] = await Message.update(
        { is_read: true },
        { where: { ...where, id: { [Op.lte]: lastReadId } } }
    );

    emitToUser(userId, 'messages:read', { readerId: String(myId), lastReadId });
    emitToUser(myId, 'conversation:read', { userId: String(userId) });
    return updated;
};

// ─── Message Bhejna ────────────────────────────────────────
const sendMessage = async (req, res) => {
    try {
        const sender_id = req.decodedToken.user_id;
        const { message, message_type = 'text', media_url, client_id } = req.body || {};
        const receiver_id = toId(req.body?.receiver_id);
        const text = typeof message === 'string' ? message.trim() : '';

        if (!receiver_id) {
            return res.status(400).json({ error: 'receiver_id required hai' });
        }
        if (receiver_id === sender_id) {
            return res.status(400).json({ error: 'Khud ko message nahi bhej sakte' });
        }
        if (!text && !media_url) {
            return res.status(400).json({ error: 'Message ya media zaroor chahiye' });
        }
        if (text.length > MAX_MESSAGE_LENGTH) {
            return res.status(400).json({ error: `Message ${MAX_MESSAGE_LENGTH} characters se lamba hai` });
        }
        if (!MESSAGE_TYPES.includes(message_type)) {
            return res.status(400).json({ error: 'message_type ghalat hai' });
        }

        const [sender, receiver] = await Promise.all([
            User.findByPk(sender_id, { attributes: USER_FIELDS }),
            User.findByPk(receiver_id, { attributes: USER_FIELDS })
        ]);
        if (!receiver) {
            return res.status(404).json({ error: 'Receiver nahi mila' });
        }

        const newMessage = await Message.create({
            sender_id,
            receiver_id,
            message: text || null,
            media_url: media_url || null,
            message_type
        });

        const data = { ...newMessage.toJSON(), sender, receiver };

        emitToUser(receiver_id, 'message:receive', data);
        // Sender ke baqi tabs bhi sync rahen. client_id se duplicate nahi banta.
        emitToUser(sender_id, 'message:sent', { ...data, client_id });

        return res.status(201).json({ message: 'Message bhej diya', data });
    } catch (err) {
        return serverError(res, 'sendMessage', err);
    }
};

// ─── Inbox (sab conversations) ─────────────────────────────
const getInbox = async (req, res) => {
    try {
        const myId = req.decodedToken.user_id;

        const messages = await Message.findAll({
            where: {
                [Op.or]: [
                    { receiver_id: myId, is_deleted_by_receiver: false },
                    { sender_id: myId,   is_deleted_by_sender:   false }
                ]
            },
            include: [
                { model: User, as: 'sender',   attributes: USER_FIELDS },
                { model: User, as: 'receiver', attributes: USER_FIELDS }
            ],
            order: [['id', 'DESC']]
        });

        // Har user ka sirf aakhri message, sath unread count
        const conversations = new Map();
        for (const msg of messages) {
            const otherId = msg.sender_id === myId ? msg.receiver_id : msg.sender_id;
            if (!conversations.has(otherId)) {
                conversations.set(otherId, { ...msg.toJSON(), unread_count: 0 });
            }
            if (msg.receiver_id === myId && !msg.is_read) {
                conversations.get(otherId).unread_count += 1;
            }
        }

        return res.status(200).json({ data: [...conversations.values()] });
    } catch (err) {
        return serverError(res, 'getInbox', err);
    }
};

// ─── Conversation (do logon ke beech) ──────────────────────
// ?before=<messageId> se us se purane messages milte hain
const getConversation = async (req, res) => {
    try {
        const myId = req.decodedToken.user_id;
        const userId = toId(req.params.userId);
        if (!userId) return res.status(400).json({ error: 'userId ghalat hai' });

        const before = toId(req.query.before);
        const page   = toId(req.query.page) || 1;
        const limit  = Math.min(toId(req.query.limit) || 20, 100);

        const where = {
            [Op.or]: [
                { sender_id: myId,   receiver_id: userId, is_deleted_by_sender:   false },
                { sender_id: userId, receiver_id: myId,   is_deleted_by_receiver: false }
            ]
        };
        if (before) where.id = { [Op.lt]: before };

        const { count, rows } = await Message.findAndCountAll({
            where,
            include: [
                { model: User, as: 'sender',   attributes: USER_FIELDS },
                { model: User, as: 'receiver', attributes: USER_FIELDS }
            ],
            order: [['id', 'DESC']],
            limit,
            offset: before ? 0 : (page - 1) * limit
        });

        await markConversationRead(myId, userId);

        return res.status(200).json({
            total:      count,
            page,
            totalPages: Math.ceil(count / limit),
            data:       rows.reverse()
        });
    } catch (err) {
        return serverError(res, 'getConversation', err);
    }
};

// ─── Conversation Read ──────────────────────────────────────
const markRead = async (req, res) => {
    try {
        const userId = toId(req.params.userId);
        if (!userId) return res.status(400).json({ error: 'userId ghalat hai' });

        const updated = await markConversationRead(req.decodedToken.user_id, userId);
        return res.status(200).json({ updated });
    } catch (err) {
        return serverError(res, 'markRead', err);
    }
};

// ─── Message Delete (sirf apne liye) ────────────────────────
const deleteMessage = async (req, res) => {
    try {
        const myId = req.decodedToken.user_id;

        const msg = await Message.findByPk(toId(req.params.messageId) || 0);
        if (!msg) {
            return res.status(404).json({ error: 'Message nahi mila' });
        }

        let otherId;
        if (msg.sender_id === myId) {
            otherId = msg.receiver_id;
            await msg.update({ is_deleted_by_sender: true });
        } else if (msg.receiver_id === myId) {
            otherId = msg.sender_id;
            await msg.update({ is_deleted_by_receiver: true });
        } else {
            return res.status(403).json({ error: 'Allowed nahi' });
        }

        emitToUser(myId, 'message:deleted', { messageId: msg.id, userId: String(otherId) });

        return res.status(200).json({ message: 'Message delete ho gaya' });
    } catch (err) {
        return serverError(res, 'deleteMessage', err);
    }
};

// ─── Unread Count ───────────────────────────────────────────
const getUnreadCount = async (req, res) => {
    try {
        const unread = await Message.count({
            where: {
                receiver_id: req.decodedToken.user_id,
                is_read: false,
                is_deleted_by_receiver: false
            }
        });
        return res.status(200).json({ unread });
    } catch (err) {
        return serverError(res, 'getUnreadCount', err);
    }
};

module.exports = {
    sendMessage,
    getConversation,
    getInbox,
    markRead,
    deleteMessage,
    getUnreadCount
};
