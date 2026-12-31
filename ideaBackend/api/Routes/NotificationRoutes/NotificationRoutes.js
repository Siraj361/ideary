const router = require('express').Router();
const VerifyJWTtoken = require('../../Middleware/verify_jwt_token.js');
const NotificationController = require('../../Controller/NotificationController/NotificationController.js');

router.get('/',             VerifyJWTtoken, NotificationController.getNotifications);
router.get('/unread-count', VerifyJWTtoken, NotificationController.getUnreadCount);
router.put('/read',         VerifyJWTtoken, NotificationController.markRead);

module.exports = router;
