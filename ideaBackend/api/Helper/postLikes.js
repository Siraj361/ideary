const db = require('../Model/index.js');

// Posts ya comments ke sath batao ke is user ne kaunse like kiye hain (guest ke liye sab false)
const withIsLiked = async (rows, userId, LikeModel = db.PostLike, key = 'postId') => {
    const liked = new Set();
    if (userId && rows.length) {
        const likes = await LikeModel.findAll({
            where: { userId, [key]: rows.map((row) => row.id) },
            attributes: [key]
        });
        likes.forEach((like) => liked.add(like[key]));
    }
    return rows.map((row) => ({ ...row.toJSON(), is_liked: liked.has(row.id) }));
};

// Pehle se like hai to hatao, warna lagao. target (post / comment) ki likes ginti bhi badalti hai.
const toggleLike = async (target, userId, LikeModel, key) => {
    const where = { [key]: target.id, userId };
    let isLiked;
    try {
        isLiked = await db.sequelize.transaction(async (transaction) => {
            const removed = await LikeModel.destroy({ where, transaction });
            if (!removed) await LikeModel.create(where, { transaction });
            await target.increment('likes', { by: removed ? -1 : 1, transaction });
            return !removed;
        });
    } catch (err) {
        // Do requests ek sath aayin aur doosri ne like laga diya
        if (err.name !== 'SequelizeUniqueConstraintError') throw err;
        isLiked = true;
    }
    await target.reload();
    return isLiked;
};

module.exports = { withIsLiked, toggleLike };
