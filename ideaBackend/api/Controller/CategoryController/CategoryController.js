'use strict';
const db = require('../../Model/index.js');
const Category = db.Category;
const Post = db.Post;
const { Op } = require('sequelize');
const { withIsLiked } = require('../../Helper/postLikes.js');

// ─── Helper: slug banao ──────────────────────────────────────
const makeSlug = (name) =>
    name.trim().toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');

// ════════════════════════════════════════════════════════════
// PUBLIC ROUTES
// ════════════════════════════════════════════════════════════

// GET /api/categories
// Sab active categories return karo (sorted by sort_order)
const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.findAll({
            where: { is_active: true },
            order: [['sort_order', 'ASC'], ['name', 'ASC']],
            attributes: ['id', 'name', 'slug', 'emoji', 'description', 'color', 'post_count']
        });
        return res.status(200).json({ categories });
    } catch (err) {
        console.error('getAllCategories error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// GET /api/categories/:slug
// Ek category detail + uske posts
const getCategoryBySlug = async (req, res) => {
    try {
        const { slug } = req.params;
        const page   = parseInt(req.query.page)  || 1;
        const limit  = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const category = await Category.findOne({
            where: { slug, is_active: true }
        });

        if (!category) {
            return res.status(404).json({ error: 'Category not found' });
        }

        // Is category ke posts
        const { count, rows: posts } = await Post.findAndCountAll({
            where: { categoryId: category.id },
            order: [['createdAt', 'DESC']],
            limit,
            offset,
            include: [
                {
                    model: db.User,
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

        return res.status(200).json({
            category,
            posts: await withIsLiked(posts, req.decodedToken?.user_id),
            total:      count,
            page,
            totalPages: Math.ceil(count / limit)
        });
    } catch (err) {
        console.error('getCategoryBySlug error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// GET /api/categories/search?q=tech
// Category search (name ya description mein)
const searchCategories = async (req, res) => {
    try {
        const { q } = req.query;
        if (!q || q.trim().length < 2) {
            return res.status(400).json({ error: 'Search query at least 2 characters chahiye' });
        }

        const categories = await Category.findAll({
            where: {
                is_active: true,
                [Op.or]: [
                    { name:        { [Op.like]: `%${q}%` } },
                    { description: { [Op.like]: `%${q}%` } },
                    { slug:        { [Op.like]: `%${q}%` } }
                ]
            },
            order: [['post_count', 'DESC']],
            attributes: ['id', 'name', 'slug', 'emoji', 'description', 'color', 'post_count']
        });

        return res.status(200).json({ categories });
    } catch (err) {
        console.error('searchCategories error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// GET /api/categories/trending
// Sabse zyada posts wali top 8 categories
const getTrendingCategories = async (req, res) => {
    try {
        const categories = await Category.findAll({
            where: { is_active: true, post_count: { [Op.gt]: 0 } },
            order: [['post_count', 'DESC']],
            limit: 8,
            attributes: ['id', 'name', 'slug', 'emoji', 'color', 'post_count']
        });
        return res.status(200).json({ categories });
    } catch (err) {
        console.error('getTrendingCategories error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ════════════════════════════════════════════════════════════
// ADMIN ROUTES (auth + admin role required)
// ════════════════════════════════════════════════════════════

// GET /api/categories/admin/all
// Admin ke liye — inactive bhi dikhao
const adminGetAll = async (req, res) => {
    try {
        const categories = await Category.findAll({
            order: [['sort_order', 'ASC']],
        });
        return res.status(200).json({ categories });
    } catch (err) {
        console.error('adminGetAll error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// POST /api/categories
// Nayi category banao
const createCategory = async (req, res) => {
    try {
        const { name, emoji, description, color, sort_order } = req.body;

        if (!name || name.trim().length < 2) {
            return res.status(400).json({ error: 'Name at least 2 characters chahiye' });
        }

        const slug = makeSlug(name);

        // Duplicate check
        const existing = await Category.findOne({ where: { slug } });
        if (existing) {
            return res.status(409).json({ error: 'Is naam ki category already exist karti hai' });
        }

        const category = await Category.create({
            name:       name.trim(),
            slug,
            emoji:      emoji      || '📁',
            description:description || null,
            color:      color      || '#3B82F6',
            sort_order: sort_order || 0,
            is_active:  true,
            post_count: 0
        });

        return res.status(201).json({
            message: 'Category create ho gayi',
            category
        });
    } catch (err) {
        console.error('createCategory error:', err);
        return res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
};

// PUT /api/categories/:id
// Category update karo
const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, emoji, description, color, sort_order, is_active } = req.body;

        const category = await Category.findByPk(id);
        if (!category) {
            return res.status(404).json({ error: 'Category nahi mili' });
        }

        const updateData = {};
        if (name !== undefined) {
            updateData.name = name.trim();
            updateData.slug = makeSlug(name);

            // Slug duplicate check (apne aap ko exclude karo)
            const duplicate = await Category.findOne({
                where: { slug: updateData.slug, id: { [Op.ne]: id } }
            });
            if (duplicate) {
                return res.status(409).json({ error: 'Yeh naam already use ho raha hai' });
            }
        }
        if (emoji       !== undefined) updateData.emoji       = emoji;
        if (description !== undefined) updateData.description = description;
        if (color       !== undefined) updateData.color       = color;
        if (sort_order  !== undefined) updateData.sort_order  = sort_order;
        if (is_active   !== undefined) updateData.is_active   = is_active;

        await category.update(updateData);

        return res.status(200).json({
            message: 'Category update ho gayi',
            category
        });
    } catch (err) {
        console.error('updateCategory error:', err);
        return res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
};

// DELETE /api/categories/:id
// Category delete karo (soft delete — is_active = false)
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const category = await Category.findByPk(id);
        if (!category) {
            return res.status(404).json({ error: 'Category nahi mili' });
        }

        // Hard delete nahi — sirf deactivate
        await category.update({ is_active: false });

        return res.status(200).json({ message: 'Category deactivate ho gayi' });
    } catch (err) {
        console.error('deleteCategory error:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

// ─── Internal helper — post create/delete par call karo ─────
// PostController mein import karke use karo
const incrementPostCount = async (categoryId) => {
    if (!categoryId) return;
    await Category.increment('post_count', { where: { id: categoryId } });
};

const decrementPostCount = async (categoryId) => {
    if (!categoryId) return;
    await Category.decrement('post_count', {
        where: { id: categoryId, post_count: { [Op.gt]: 0 } }
    });
};

module.exports = {
    getAllCategories,
    getCategoryBySlug,
    searchCategories,
    getTrendingCategories,
    adminGetAll,
    createCategory,
    updateCategory,
    deleteCategory,
    // Internal helpers for PostController
    incrementPostCount,
    decrementPostCount,
};
