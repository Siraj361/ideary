'use strict';
const express = require('express');
const router = express.Router();
const VerifyJWTtoken = require('../../Middleware/verify_jwt_token.js');
const OptionalJWT = require('../../Middleware/optional_jwt_token.js');
const { readPostImage } = require('../../Includes/postImage.js');
const PostController = require('../../Controller/PostController/PostController.js');

// ✅ IMPORTANT: specific routes pehle, dynamic (:postId) baad mein

router.get('/trending/topics',   PostController.getTrendingTopics);
router.get('/search',            PostController.searchPosts);
router.get('/trending/creators', OptionalJWT, PostController.getTrendingCreators);  // ✅ new
router.get('/user/:userId',      OptionalJWT, PostController.getUserPosts);
router.get('/',                  OptionalJWT, PostController.getPosts);              // ?category=slug&type=idea

router.get('/:postId',           OptionalJWT, PostController.getPostById);
router.post('/',                 VerifyJWTtoken, readPostImage, PostController.createPost);
router.put('/:postId',           VerifyJWTtoken, readPostImage, PostController.updatePost);
router.delete('/:postId',        VerifyJWTtoken, PostController.deletePost);
router.post('/:postId/like',     VerifyJWTtoken, PostController.likePost);
router.post('/views',            OptionalJWT, PostController.recordViews);
router.post('/:postId/share',    VerifyJWTtoken, PostController.sharePost);
router.post('/comments/:commentId/like', VerifyJWTtoken, PostController.likeComment);
router.put('/comments/:commentId',       VerifyJWTtoken, PostController.updateComment);
router.delete('/comments/:commentId',    VerifyJWTtoken, PostController.deleteComment);
router.get('/:postId/comments',  OptionalJWT, PostController.getPostComments);
router.post('/:postId/comments', VerifyJWTtoken, PostController.addComment);

module.exports = router;
