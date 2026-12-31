'use strict';
const db = require('../../Model/index.js');
const Post      = db.Post;
const Comment   = db.Comment;
const User      = db.User;
const Category  = db.Category;
const { Op }    = require('sequelize');
const { emitToPost, emitToAll, emitToUser } = require('../../Helper/socket.js');
const { addNotification, removeNotification } = require('../../Helper/notify.js');
const { withIsLiked, toggleLike } = require('../../Helper/postLikes.js');
const PostLike    = db.PostLike;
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
    comments: post.comments_count
});

// ─── Category helpers import karo ───────────────────────────
const {
    incrementPostCount,
    decrementPostCount
} = require('../CategoryController/CategoryController.js');

// ════════════════════════════════════════════════════════════
// GET /api/posts   (optional: ?category=technology&type=article)
// ════════════════════════════════════════════════════════════
const getPosts = async (req, res) => {
    try {
        const { category, type } = req.query;
        const page   = parseInt(req.query.page)  || 1;
        const limit  = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const postWhere = {};
        if (type && ['idea', 'article'].includes(type)) {
            postWhere.type = type;
        }

        // Category filter — slug se categoryId nikalo
        if (category) {
            const cat = await Category.findOne({ where: { slug: category, is_active: true } });
            if (cat) postWhere.categoryId = cat.id;
        }

        const { count, rows: posts } = await Post.findAndCountAll({
            where: postWhere,
            order: [['createdAt', 'DESC']],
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
// GET /api/posts/trending/creators
// Logged-in user ko exclude karo
// ════════════════════════════════════════════════════════════
const getTrendingCreators = async (req, res) => {
    try {
        const loggedInUserId = req.decodedToken?.user_id || null;

        const whereClause = {};
        if (loggedInUserId) {
            whereClause.id = { [Op.ne]: loggedInUserId };
        }

        const creators = await User.findAll({
            where: whereClause,
            attributes: ['id', 'username', 'avatar', 'is_online', 'bio', 'followers', 'following'],
            order: [['followers', 'DESC']],
            limit: 5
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

// ════════════════════════════════════════════════════════════
// POST /api/posts
// ════════════════════════════════════════════════════════════
const createPost = async (req, res) => {
    try {
        const authorId = req.decodedToken.user_id;
        const { type, title, content, categoryId, categorySlug } = req.body;

        if (!content) {
            return res.status(400).json({ error: 'Content is required' });
        }

        // ─── Category resolve karo ───────────────────────────
        let resolvedCategoryId = null;

        if (categoryId) {
            // Direct ID diya tha
            const cat = await Category.findByPk(categoryId);
            if (cat && cat.is_active) resolvedCategoryId = cat.id;
        } else if (categorySlug) {
            // Slug se dhundho
            const cat = await Category.findOne({ where: { slug: categorySlug, is_active: true } });
            if (cat) resolvedCategoryId = cat.id;
        }

        // Fallback: pehli active category (Technology)
        if (!resolvedCategoryId) {
            const defaultCat = await Category.findOne({
                where: { is_active: true },
                order: [['sort_order', 'ASC']]
            });
            if (defaultCat) resolvedCategoryId = defaultCat.id;
        }

        const post = await Post.create({
            type:        type || 'idea',
            title:       title || null,
            content,
            categoryId:  resolvedCategoryId,
            authorId,
            likes:          0,
            comments_count: 0,
            views:          0,
            shares:         0
        });

        // ✅ Category post_count increment
        if (resolvedCategoryId) {
            await incrementPostCount(resolvedCategoryId);
        }

        // Full post with associations return karo
        const fullPost = await Post.findByPk(post.id, {
            include: [
                {
                    model: User,
                    as: 'author',
                    attributes: ['id', 'username', 'avatar', 'is_online']
                },
                {
                    model: Category,
                    as: 'category',
                    attributes: ['id', 'name', 'slug', 'emoji', 'color']
                }
            ]
        });

        return res.status(201).json({ message: 'Post create ho gaya', post: fullPost });
    } catch (err) {
        console.error('createPost error:', err);
        return res.status(500).json({ error: 'Internal Server Error', details: err.message });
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

// POST /api/posts/:postId/view
const incrementView = async (req, res) => {
    try {
        const { postId } = req.params;
        const post = await Post.findByPk(postId);
        if (!post) return res.status(404).json({ error: 'Post not found' });

        await post.increment('views', { by: 1 });
        await post.reload();
        return res.status(200).json({ views: post.views });
    } catch (err) {
        console.error('incrementView error:', err);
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
        const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
        const authorId = req.decodedToken.user_id;

        if (!content) return res.status(400).json({ error: 'Content required' });
        if (content.length > MAX_COMMENT_LENGTH) {
            return res.status(400).json({ error: `Comment ${MAX_COMMENT_LENGTH} characters se lamba hai` });
        }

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

module.exports = {
    likeComment,
    getPosts,
    getTrendingTopics,
    getTrendingCreators,
    getUserPosts,
    getPostById,
    createPost,
    likePost,
    incrementView,
    sharePost,
    getPostComments,
    addComment,
};
