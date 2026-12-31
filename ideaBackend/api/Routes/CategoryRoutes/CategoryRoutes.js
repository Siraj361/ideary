'use strict';
const express = require('express');
const router  = express.Router();
const optionalToken = require('../../Middleware/optional_jwt_token.js');
const verifyToken = require('../../Middleware/verify_jwt_token.js');

const {
    getAllCategories,
    getCategoryBySlug,
    searchCategories,
    getTrendingCategories,
    adminGetAll,
    createCategory,
    updateCategory,
    deleteCategory,
} = require('../../Controller/CategoryController/CategoryController.js');

const isAdmin = (req, res, next) => next(); // TODO: role check lagao

// ✅ SPECIFIC routes pehle (warna /:slug sab kuch match kar leta)
router.get('/trending',    getTrendingCategories);
router.get('/search',      searchCategories);          // ?q=tech
router.get('/admin/all',   verifyToken, isAdmin, adminGetAll);

// ✅ CRUD (admin)
router.post('/',           verifyToken, isAdmin, createCategory);
router.put('/:id',         verifyToken, isAdmin, updateCategory);
router.delete('/:id',      verifyToken, isAdmin, deleteCategory);

// ✅ DYNAMIC route — bilkul last mein
router.get('/',            getAllCategories);
router.get('/:slug',       optionalToken, getCategoryBySlug);         // category + uske posts

module.exports = router;
