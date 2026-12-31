const router = require('express').Router();
const MessageController = require('../../Controller/MessageController/MessageController.js');
const VerifyJWTtoken = require('../../Middleware/verify_jwt_token.js');



router.post('/send',                  VerifyJWTtoken,  MessageController.sendMessage);
router.get('/inbox',                    VerifyJWTtoken,  MessageController.getInbox);
router.get('/unread-count',             VerifyJWTtoken,  MessageController.getUnreadCount);
router.get('/conversation/:userId',     VerifyJWTtoken,  MessageController.getConversation);
router.put('/read/:userId',             VerifyJWTtoken,  MessageController.markRead);
router.delete('/:messageId',            VerifyJWTtoken,  MessageController.deleteMessage);

module.exports = router;