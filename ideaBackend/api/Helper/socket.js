const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const db = require('../Model/index.js');

const User = db.User;

// Page refresh par user foran "offline" na dikhe, is liye thora intezar
const OFFLINE_GRACE_MS = 3000;
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

let io = null;

// userId -> Set(socketId). Ek user ke kai tabs / devices ho sakte hain
const onlineUsers = new Map();
const offlineTimers = new Map();

const userRoom = (userId) => `user:${userId}`;
const postRoom = (postId) => `post:${postId}`;

const toId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

const broadcastOnline = () => io.emit('users:online', [...onlineUsers.keys()]);

const saveOnlineStatus = async (userId) => {
    try {
        await User.update(
            { is_online: onlineUsers.has(userId) },
            { where: { id: userId }, silent: true }
        );
    } catch (err) {
        console.error('is_online update error:', err.message);
    }
};

const addSocket = (userId, socketId) => {
    clearTimeout(offlineTimers.get(userId));
    offlineTimers.delete(userId);

    if (onlineUsers.has(userId)) {
        onlineUsers.get(userId).add(socketId);
        return false;
    }
    onlineUsers.set(userId, new Set([socketId]));
    return true;
};

const removeSocket = (userId, socketId) => {
    const sockets = onlineUsers.get(userId);
    if (!sockets) return;
    sockets.delete(socketId);
    if (sockets.size > 0) return; // doosra tab abhi khula hai

    clearTimeout(offlineTimers.get(userId));
    offlineTimers.set(userId, setTimeout(() => {
        offlineTimers.delete(userId);
        if (onlineUsers.get(userId)?.size) return;
        onlineUsers.delete(userId);
        broadcastOnline();
        saveOnlineStatus(userId);
    }, OFFLINE_GRACE_MS));
};

// Har socket ka JWT check hota hai. User id token se aati hai, client se nahi.
const authenticate = async (socket, next) => {
    let decoded;
    try {
        decoded = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
    } catch {
        return next(new Error('unauthorized'));
    }

    try {
        const user = await User.findOne({
            where: { id: decoded.user_id, email: decoded.email },
            attributes: ['id']
        });
        if (!user) return next(new Error('unauthorized'));

        socket.data.userId = String(user.id);
        socket.data.expiresAt = decoded.exp ? decoded.exp * 1000 : null;
        return next();
    } catch (err) {
        console.error('Socket auth error:', err.message);
        return next(new Error('server_error'));
    }
};

const onConnection = (socket) => {
    const { userId, expiresAt } = socket.data;

    socket.join(userRoom(userId));

    if (addSocket(userId, socket.id)) {
        broadcastOnline();
        saveOnlineStatus(userId);
    } else {
        socket.emit('users:online', [...onlineUsers.keys()]);
    }

    // Token expire hote hi connection bhi band
    let expiryTimer = null;
    if (expiresAt) {
        const delay = Math.min(Math.max(expiresAt - Date.now(), 0), MAX_TIMEOUT_MS);
        expiryTimer = setTimeout(() => {
            socket.emit('session:expired');
            socket.disconnect(true);
        }, delay);
    }

    const relayTyping = (event) => (payload) => {
        const receiverId = toId(payload?.receiverId);
        if (receiverId) io.to(userRoom(receiverId)).emit(event, { senderId: userId });
    };
    socket.on('typing:start', relayTyping('typing:show'));
    socket.on('typing:stop', relayTyping('typing:hide'));

    socket.on('post:join', (postId) => {
        const id = toId(postId);
        if (id) socket.join(postRoom(id));
    });
    socket.on('post:leave', (postId) => {
        const id = toId(postId);
        if (id) socket.leave(postRoom(id));
    });

    socket.on('disconnect', () => {
        clearTimeout(expiryTimer);
        removeSocket(userId, socket.id);
    });
};

// Server crash / restart ke baad purane "online" flags saaf karo
const resetStaleOnline = async () => {
    try {
        await User.update(
            { is_online: false },
            {
                where: { is_online: true, id: { [Op.notIn]: [0, ...onlineUsers.keys()] } },
                silent: true
            }
        );
    } catch (err) {
        console.error('is_online reset error:', err.message);
    }
};

const initSocket = (server) => {
    io = new Server(server, {
        cors: { origin: '*', methods: ['GET', 'POST'] }
    });
    io.use(authenticate);
    io.on('connection', onConnection);
    resetStaleOnline();
    return io;
};

// User ke tamam tabs / devices ko event bhejo
const emitToUser = (userId, event, payload) => {
    io?.to(userRoom(userId)).emit(event, payload);
};

// Jo log ye post khol kar baithe hain unko event bhejo
const emitToPost = (postId, event, payload) => {
    io?.to(postRoom(postId)).emit(event, payload);
};

// Tamam connected users ko event bhejo
const emitToAll = (event, payload) => {
    io?.emit(event, payload);
};

module.exports = { initSocket, emitToUser, emitToPost, emitToAll };
