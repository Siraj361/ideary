const express = require('express');
const router = express.Router();
const VerifyJWTtoken = require('../../Middleware/verify_jwt_token.js');
const upload = require('../../Includes/multer.js');
const UserController = require('../../Controller/UserController/UserController.js');

router.get('/me', VerifyJWTtoken, UserController.getMe);
router.get('/search', VerifyJWTtoken, UserController.searchUsers);
router.get('/:userId', VerifyJWTtoken, UserController.getUserById);
router.put('/:userId', VerifyJWTtoken, upload, UserController.updateUser);
router.post('/:userId/follow', VerifyJWTtoken, UserController.toggleFollowUser);
router.get('/:userId/followers', VerifyJWTtoken, UserController.getUserFollowers);
router.get('/:userId/following', VerifyJWTtoken, UserController.getUserFollowing);

module.exports = router;
