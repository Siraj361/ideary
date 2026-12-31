'use strict';
const db = require('../../Model/index.js');
const Post      = db.Post;
const Comment   = db.Comment;
const User      = db.User;
const Category  = db.Category;
const { Op }    = require('sequelize');
const { emitToPost, emitToAll, emitToUser } = require('../../Helper/socket.js');
const { addNotification, removeNotification, removeNotificationsWhere } = require('../../Helper/notify.js');
const { withIsLiked, toggleLike } = require('../../Helper/postLikes.js');
const { savePostImage, deletePostImage } = require('../../Includes/postImage.js');
const PostLike    = db.PostLike;
const PostView    = db.PostView;
const Follow      = db.Follow;
const CommentLike = db.CommentLike;
const MAX_COMMENT_LENGTH = 2000;
const COMMENT_AUTHOR = {
    model: User,
    as: 'author',
    attributes: ['id', 'username', 'avatar', 'is_online']
};

// Feed mein likes / comments ki ginti sab ke liye live update karo
const emitStats = (post) => emitToAll('post:stats', {
    postId: post.id,
    likes: post.likes,
    comments: post.comments_count,
    views: post.views
});

const toIds = (values, max) =>
    [...new Set(values.map(Number))].filter((id) => Number.isInteger(id) && id > 0).slice(0, max);

const likePattern = (query) => `%${query.replace(/[\\%_]/g, '\\$&')}%`;

// feed: jis par zyada views wo upar. Waqt ke sath score ahista ahista kam hota hai,
// warna purani mashhoor posts hamesha upar rahengi aur nayi kabhi nazar nahi aayengi
const SORTS = {
    feed: [
        [db.sequelize.literal(
            '(posts.views + 1) / SQRT(GREATEST(TIMESTAMPDIFF(HOUR, posts.created_at, NOW()), 0) / 24 + 1)'
        ), 'DESC'],
        ['id', 'DESC']
    ],
    popular: [['likes', 'DESC'], ['views', 'DESC'], ['id', 'DESC']],
    latest: [['createdAt', 'DESC'], ['id', 'DESC']]
};

// ─── Category helpers import karo ───────────────────────────
const {
    incrementPostCount,
    decrementPostCount
} = require('../CategoryController/CategoryController.js');

// ════════════════════════════════════════════════════════════
// GET /api/posts   ?sort=feed|popular|latest &category=slug &type=article &exclude=1,2,3
// exclude: jo posts screen par aa chuki hain. Ranking badalti rehti hai, is liye page number
// se posts dobara aa jati ya reh jati hain
// ════════════════════════════════════════════════════════════
const getPosts = async (req, res) => {
    try {
        const { category, type } = req.query;
        const page   = parseInt(req.query.page)  || 1;
        const limit  = Math.min(parseInt(req.query.limit) || 10, 50);
        const offset = (page - 1) * limit;

        const postWhere = {};
        if (type && ['idea', 'article'].includes(type)) {
            postWhere.type = type;
        }

        // Category filter — slug se categoryId nikalo
        if (category) {
            const cat = await Category.findOne({ where: { slug: category, is_active: true } });
            postWhere.categoryId = cat ? cat.id : 0; // ghalat category = koi post nahi
        }

        const exclude = toIds(String(req.query.exclude || '').split(','), 2000);
        if (exclude.length) postWhere.id = { [Op.notIn]: exclude };

        const { count, rows: posts } = await Post.findAndCountAll({
            where: postWhere,
            order: SORTS[req.query.sort] || SORTS.latest,
            limit,
            offset,
            include: [
                {
                    model: User,
                    as: 'author',
                    attributes: ['id', 'username', 'avatar', 'cover_photo', 'is_online', 'bio', 'followers', 'following']
                },
                {
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'name', 'slug', 'emoji', 'color']
                }
            ]
        });

        return res.status(200).json({
            posts: await withIsLiked(posts, req.decodedToken?.user_id),
            total:      count,
            hasMore:    count > offset + posts.length,
            page,
            totalPages: Math.ceil(count / limit)
        });
    } catch (err) {
        console.error('getPosts error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// GET /api/posts/trending/topics
// ════════════════════════════════════════════════════════════
const getTrendingTopics = async (req, res) => {
    try {
        // DB se real trending (post_count descending)
        const cats = await Category.findAll({
            where: { is_active: true },
            order: [['post_count', 'DESC']],
            limit: 5,
            attributes: ['name', 'slug', 'emoji']
        });
        const topics = cats.map(c => c.name);
        return res.status(200).json({ topics });
    } catch (err) {
        console.error('getTrendingTopics error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// GET /api/posts/search?q=...   (title aur content mein)
// ════════════════════════════════════════════════════════════
const searchPosts = async (req, res) => {
    try {
        const q = text(req.query.q);
        if (!q) return res.status(200).json({ posts: [] });

        const match = { [Op.like]: likePattern(q) };
        const posts = await Post.findAll({
            where: { [Op.or]: [{ title: match }, { content: match }] },
            attributes: ['id', 'type', 'title', 'content', 'image', 'views'],
            order: [['views', 'DESC'], ['id', 'DESC']],
            limit: 6,
            include: [{ model: User, as: 'author', attributes: ['id', 'username', 'avatar'] }]
        });
        return res.status(200).json({ posts });
    } catch (err) {
        console.error('searchPosts error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// GET /api/posts/trending/creators   ?limit=5
// Khud ko aur jin ko pehle se follow kiya hai unko mat dikhao
// ════════════════════════════════════════════════════════════
const getTrendingCreators = async (req, res) => {
    try {
        const loggedInUserId = req.decodedToken?.user_id || null;

        const whereClause = {};
        if (loggedInUserId) {
            const following = await Follow.findAll({
                where: { followerId: loggedInUserId },
                attributes: ['followingId']
            });
            whereClause.id = { [Op.notIn]: [loggedInUserId, ...following.map((f) => f.followingId)] };
        }

        const creators = await User.findAll({
            where: whereClause,
            attributes: ['id', 'username', 'avatar', 'is_online', 'bio', 'followers', 'following'],
            order: [['followers', 'DESC'], ['id', 'DESC']],
            limit: Math.min(parseInt(req.query.limit) || 5, 50)
        });

        return res.status(200).json({ creators });
    } catch (err) {
        console.error('getTrendingCreators error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// GET /api/posts/user/:userId
// ════════════════════════════════════════════════════════════
const getUserPosts = async (req, res) => {
    try {
        const { userId } = req.params;
        const posts = await Post.findAll({
            where: { authorId: userId },
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: User,
                    as: 'author',
                    attributes: ['id', 'username', 'avatar', 'is_online', 'bio', 'followers', 'following']
                },
                {
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'name', 'slug', 'emoji', 'color']
                }
            ]
        });
        return res.status(200).json(await withIsLiked(posts, req.decodedToken?.user_id));
    } catch (err) {
        console.error('getUserPosts error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// GET /api/posts/:postId
// ════════════════════════════════════════════════════════════
const getPostById = async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findByPk(postId, {
            include: [
                {
                    model: User,
                    as: 'author',
                    attributes: ['id', 'username', 'avatar', 'is_online', 'bio', 'followers', 'following']
                },
                {
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'name', 'slug', 'emoji', 'color']
                }
            ]
        });
        if (!post) return res.status(404).json({ error: 'Post not found' });
        const [result] = await withIsLiked([post], req.decodedToken?.user_id);
        return res.status(200).json(result);
    } catch (err) {
        console.error('getPostById error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Create aur edit dono ke liye. Ghalti ho to { error } return karta hai
const readPostFields = (body, hasImage) => {
    const type = body.type === 'article' ? 'article' : 'idea';
    const title = type === 'article' ? text(body.title) : '';
    const content = text(body.content);
    if (!content && !hasImage) return { error: 'Content is required' };
    if (type === 'article' && !title) return { error: 'Article ka title zaroori hai' };
    if (title.length > 255) return { error: 'Title bohat lamba hai' };
    return { fields: { type, title: title || null, content } };
};

const findActiveCategory = ({ categoryId, categorySlug }) => {
    if (categoryId) return Category.findOne({ where: { id: categoryId, is_active: true } });
    if (categorySlug) return Category.findOne({ where: { slug: categorySlug, is_active: true } });
    return null;
};

const findFullPost = (id) => Post.findByPk(id, {
    include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'avatar', 'is_online'] },
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug', 'emoji', 'color'] }
    ]
});

// ════════════════════════════════════════════════════════════
// POST /api/posts   (JSON, ya photo ke sath multipart: image)
// ════════════════════════════════════════════════════════════
const createPost = async (req, res) => {
    try {
        const body = req.body || {};
        const { error, fields } = readPostFields(body, Boolean(req.file));
        if (error) return res.status(400).json({ error });

        // Category na mile to General, wo bhi na ho to pehli active category
        const category = await findActiveCategory(body)
            || await findActiveCategory({ categorySlug: 'general' })
            || await Category.findOne({ where: { is_active: true }, order: [['sort_order', 'ASC']] });

        const image = req.file ? await savePostImage(req.file) : null;
        const post = await Post.create({
            ...fields,
            image,
            categoryId: category ? category.id : null,
            authorId: req.decodedToken.user_id
        });
        await incrementPostCount(post.categoryId);

        return res.status(201).json({ message: 'Post create ho gaya', post: await findFullPost(post.id) });
    } catch (err) {
        console.error('createPost error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// PUT /api/posts/:postId   (sirf apni post). removeImage=true photo hata deta hai
// ════════════════════════════════════════════════════════════
const updatePost = async (req, res) => {
    try {
        const post = await Post.findByPk(Number(req.params.postId) || 0);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        if (post.authorId !== req.decodedToken.user_id) {
            return res.status(403).json({ error: 'Ye aap ki post nahi hai' });
        }

        const body = req.body || {};
        const keepsImage = Boolean(post.image) && String(body.removeImage) !== 'true';
        const { error, fields } = readPostFields(body, Boolean(req.file) || keepsImage);
        if (error) return res.status(400).json({ error });

        const category = await findActiveCategory(body);
        const oldImage = post.image;
        const oldCategoryId = post.categoryId;
        let image = keepsImage ? oldImage : null;
        if (req.file) image = await savePostImage(req.file);

        await post.update({ ...fields, image, categoryId: category ? category.id : oldCategoryId });
        if (oldImage !== image) await deletePostImage(oldImage);
        if (post.categoryId !== oldCategoryId) {
            await decrementPostCount(oldCategoryId);
            await incrementPostCount(post.categoryId);
        }

        const fullPost = await findFullPost(post.id);
        emitToAll('post:updated', {
            postId: post.id,
            changes: {
                type: fullPost.type,
                title: fullPost.title,
                content: fullPost.content,
                image: fullPost.image,
                category: fullPost.category
            }
        });
        return res.status(200).json({ post: fullPost });
    } catch (err) {
        console.error('updatePost error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// DELETE /api/posts/:postId   (sirf apni post)
// Comments aur likes database khud hata deta hai (ON DELETE CASCADE)
// ════════════════════════════════════════════════════════════
const deletePost = async (req, res) => {
    try {
        const post = await Post.findByPk(Number(req.params.postId) || 0);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        if (post.authorId !== req.decodedToken.user_id) {
            return res.status(403).json({ error: 'Ye aap ki post nahi hai' });
        }

        await removeNotificationsWhere({ postId: post.id });
        await post.destroy();
        await deletePostImage(post.image);
        await decrementPostCount(post.categoryId);

        emitToAll('post:deleted', { postId: post.id });
        return res.status(200).json({ message: 'Post delete ho gaya' });
    } catch (err) {
        console.error('deletePost error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// POST /api/posts/:postId/like
// ════════════════════════════════════════════════════════════
const likePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findByPk(postId);
        if (!post) return res.status(404).json({ error: 'Post not found' });

        const userId = req.decodedToken.user_id;
        const isLiked = await toggleLike(post, userId, PostLike, 'postId');

        emitStats(post);
        emitToUser(userId, 'post:liked', { postId: post.id, isLiked });
        const notification = { userId: post.authorId, actorId: userId, type: 'like', postId: post.id };
        await (isLiked ? addNotification(notification) : removeNotification(notification));

        return res.status(200).json({ likes: post.likes, isLiked });
    } catch (err) {
        console.error('likePost error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// POST /api/posts/views   { postIds: [1, 2], guestId? }
// Post screen par parhi gayi ya kholi gayi. Ek shakhs ka ek hi view, apni post ka nahi
const recordViews = async (req, res) => {
    try {
        const userId = req.decodedToken?.user_id;
        const { postIds, guestId } = req.body || {};
        const ids = Array.isArray(postIds) ? toIds(postIds, 50) : [];
        const isGuest = typeof guestId === 'string' && /^[\w-]{16,60}$/.test(guestId);
        if (!ids.length || (!userId && !isGuest)) return res.status(400).json({ error: 'Invalid view' });

        const viewer = userId ? `u:${userId}` : `g:${guestId}`;
        const where = { id: ids };
        if (userId) where.authorId = { [Op.ne]: userId };
        const posts = await Post.findAll({ where, attributes: ['id'] });
        const seen = await PostView.findAll({ where: { viewer, postId: ids }, attributes: ['postId'] });
        const seenIds = new Set(seen.map((view) => view.postId));

        const counted = [];
        for (const { id } of posts.filter((post) => !seenIds.has(post.id))) {
            try {
                await PostView.create({ postId: id, viewer });
                counted.push(id);
            } catch (err) {
                // Do tabs se ek sath aaya: pehla gin liya gaya hai
                if (err.name !== 'SequelizeUniqueConstraintError') throw err;
            }
        }
        if (counted.length) {
            await Post.increment('views', { by: 1, where: { id: counted }, silent: true });
            (await Post.findAll({ where: { id: counted } })).forEach(emitStats);
        }

        const current = await Post.findAll({ where: { id: ids }, attributes: ['id', 'views'] });
        return res.status(200).json({ views: current.map((post) => ({ postId: post.id, views: post.views })) });
    } catch (err) {
        console.error('recordViews error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// POST /api/posts/:postId/share
const sharePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findByPk(postId);
        if (!post) return res.status(404).json({ error: 'Post not found' });

        await post.increment('shares', { by: 1 });
        await post.reload();
        return res.status(200).json({ shares: post.shares });
    } catch (err) {
        console.error('sharePost error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// Content theek ho to { content }, warna { error }
const readCommentContent = (body) => {
    const content = text(body?.content);
    if (!content) return { error: 'Content required' };
    if (content.length > MAX_COMMENT_LENGTH) {
        return { error: `Comment ${MAX_COMMENT_LENGTH} characters se lamba hai` };
    }
    return { content };
};

// GET /api/posts/:postId/comments
const getPostComments = async (req, res) => {
    try {
        const { postId } = req.params;
        const comments = await Comment.findAll({
            where: { postId },
            order: [['id', 'ASC']],
            include: [COMMENT_AUTHOR]
        });
        return res.status(200).json(
            await withIsLiked(comments, req.decodedToken?.user_id, CommentLike, 'commentId')
        );
    } catch (err) {
        console.error('getPostComments error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// POST /api/posts/:postId/comments   { content, parentId? }
// Reply ek hi level tak hoti hai: reply ki reply bhi asal comment ke neeche lagti hai
const addComment = async (req, res) => {
    try {
        const { postId } = req.params;
        const { parentId } = req.body || {};
        const { error, content } = readCommentContent(req.body);
        const authorId = req.decodedToken.user_id;

        if (error) return res.status(400).json({ error });

        const post = await Post.findByPk(postId);
        if (!post) return res.status(404).json({ error: 'Post not found' });

        let repliedTo = null;
        if (parentId) {
            repliedTo = await Comment.findOne({ where: { id: Number(parentId) || 0, postId: post.id } });
            if (!repliedTo) return res.status(404).json({ error: 'Comment not found' });
        }

        const comment = await Comment.create({
            postId: post.id,
            authorId,
            content,
            parentId: repliedTo ? repliedTo.parentId || repliedTo.id : null,
            likes: 0
        });
        await post.increment('comments_count', { by: 1 });
        await post.reload();

        const commentWithAuthor = await Comment.findByPk(comment.id, {
            include: [COMMENT_AUTHOR]
        });

        // Jo log ye post dekh rahe hain unko foran comment dikhao
        emitToPost(post.id, 'comment:new', { postId: post.id, comment: commentWithAuthor });
        emitStats(post);

        const notification = { actorId: authorId, postId: post.id, commentId: comment.id };
        if (repliedTo) await addNotification({ ...notification, userId: repliedTo.authorId, type: 'reply' });
        // Post wale ko do notifications na jayen agar reply usi ke comment par hai
        if (repliedTo?.authorId !== post.authorId) {
            await addNotification({ ...notification, userId: post.authorId, type: 'comment' });
        }

        return res.status(201).json({ comment: commentWithAuthor, comments_count: post.comments_count });
    } catch (err) {
        console.error('addComment error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// POST /api/posts/comments/:commentId/like
const likeComment = async (req, res) => {
    try {
        const comment = await Comment.findByPk(Number(req.params.commentId) || 0);
        if (!comment) return res.status(404).json({ error: 'Comment not found' });

        const userId = req.decodedToken.user_id;
        const isLiked = await toggleLike(comment, userId, CommentLike, 'commentId');
        const ids = { postId: comment.postId, commentId: comment.id };

        emitToPost(comment.postId, 'comment:stats', { ...ids, likes: comment.likes });
        emitToUser(userId, 'comment:liked', { ...ids, isLiked });
        const notification = { ...ids, userId: comment.authorId, actorId: userId, type: 'comment_like' };
        await (isLiked ? addNotification(notification) : removeNotification(notification));

        return res.status(200).json({ likes: comment.likes, isLiked });
    } catch (err) {
        console.error('likeComment error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// PUT /api/posts/comments/:commentId   (sirf apna comment)
const updateComment = async (req, res) => {
    try {
        const { error, content } = readCommentContent(req.body);
        if (error) return res.status(400).json({ error });

        const comment = await Comment.findByPk(Number(req.params.commentId) || 0);
        if (!comment) return res.status(404).json({ error: 'Comment not found' });
        if (comment.authorId !== req.decodedToken.user_id) {
            return res.status(403).json({ error: 'Ye aap ka comment nahi hai' });
        }

        await comment.update({ content });
        emitToPost(comment.postId, 'comment:updated', {
            postId: comment.postId,
            commentId: comment.id,
            content
        });
        return res.status(200).json({ content });
    } catch (err) {
        console.error('updateComment error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// DELETE /api/posts/comments/:commentId   (apna comment, ya apni post par kisi ka bhi)
// Comment ke sath us ki replies bhi jati hain (ON DELETE CASCADE)
const deleteComment = async (req, res) => {
    try {
        const comment = await Comment.findByPk(Number(req.params.commentId) || 0);
        if (!comment) return res.status(404).json({ error: 'Comment not found' });
        const post = await Post.findByPk(comment.postId);

        const userId = req.decodedToken.user_id;
        if (comment.authorId !== userId && post.authorId !== userId) {
            return res.status(403).json({ error: 'Ye aap ka comment nahi hai' });
        }

        const replies = await Comment.findAll({ where: { parentId: comment.id }, attributes: ['id'] });
        await removeNotificationsWhere({ commentId: [comment.id, ...replies.map((reply) => reply.id)] });
        await comment.destroy();
        await post.update({ comments_count: await Comment.count({ where: { postId: post.id } }) });

        emitToPost(post.id, 'comment:deleted', { postId: post.id, commentId: comment.id });
        emitStats(post);
        return res.status(200).json({ comments_count: post.comments_count });
    } catch (err) {
        console.error('deleteComment error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = {
    updatePost,
    deletePost,
    updateComment,
    deleteComment,
    likeComment,
    getPosts,
    getTrendingTopics,
    getTrendingCreators,
    getUserPosts,
    getPostById,
    createPost,
    likePost,
    recordViews,
    searchPosts,
    sharePost,
    getPostComments,
    addComment,
};
