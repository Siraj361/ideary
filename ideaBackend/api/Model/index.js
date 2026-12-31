const dbConfig = require('../Config/database.js');
const { Sequelize, DataTypes } = require('sequelize');
const migrate = require('./migrate.js');
const { TYPES: NOTIFICATION_TYPES } = require('./NotificationModel/NotificationModel.js');

const sequelize = new Sequelize(
    dbConfig.DB,
    dbConfig.USER,
    dbConfig.PASSWORD || '', {
    host: dbConfig.HOST,
    dialect: dbConfig.dialect,
    // logging: false,
    timezone: '+05:00', // PKT
});

sequelize.authenticate()
    .then(() => {
        console.log('✅ Database connection established successfully.');
    })
    .catch(err => {
        console.error('❌ Unable to connect to the database:', err);
    });

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

// ─── Models ──────────────────────────────────────────────────
db.User     = require('./UserModel/UserModel.js')(sequelize, DataTypes);
db.Post     = require('./PostModel/PostModel.js')(sequelize, DataTypes);
db.Comment  = require('./CommentModel/CommentModel.js')(sequelize, DataTypes);
db.Follow   = require('./FollowModel/FollowModel.js')(sequelize, DataTypes);
db.Message  = require('./MessageModel/Message.js')(sequelize, DataTypes);
db.Category = require('./CategoryModel/CategoryModel.js')(sequelize, DataTypes); // ✅ typo fix: b. → db.

db.PostLike     = require('./PostLikeModel/PostLikeModel.js')(sequelize, DataTypes);
db.PostView     = require('./PostViewModel/PostViewModel.js')(sequelize, DataTypes);
db.CommentLike  = require('./CommentLikeModel/CommentLikeModel.js')(sequelize, DataTypes);
db.Notification = require('./NotificationModel/NotificationModel.js')(sequelize, DataTypes);

// ─── Associations ─────────────────────────────────────────────

// User ↔ Post
db.User.hasMany(db.Post, { foreignKey: 'authorId', as: 'posts' });
db.Post.belongsTo(db.User, { foreignKey: 'authorId', as: 'author' });

// Post ↔ Comment
db.Post.hasMany(db.Comment, { foreignKey: 'postId', as: 'comments' });
db.Comment.belongsTo(db.Post, { foreignKey: 'postId', as: 'post' });

// Comment ↔ User
db.Comment.belongsTo(db.User, { foreignKey: 'authorId', as: 'author' });

// User ↔ Message
db.User.hasMany(db.Message, { foreignKey: 'sender_id',   as: 'sentMessages' });
db.User.hasMany(db.Message, { foreignKey: 'receiver_id', as: 'receivedMessages' });
db.Message.belongsTo(db.User, { foreignKey: 'sender_id',   as: 'sender' });
db.Message.belongsTo(db.User, { foreignKey: 'receiver_id', as: 'receiver' });

// User ↔ Follow (self-referential)
db.User.belongsToMany(db.User, {
    through: db.Follow,
    as: 'Followers',
    foreignKey: 'followingId',
    otherKey: 'followerId'
});
db.User.belongsToMany(db.User, {
    through: db.Follow,
    as: 'Following',
    foreignKey: 'followerId',
    otherKey: 'followingId'
});

// ✅ Category ↔ Post
db.Category.hasMany(db.Post, { foreignKey: 'categoryId', as: 'posts' });
db.Post.belongsTo(db.Category, { foreignKey: 'categoryId', as: 'category' });

// Post ↔ Like
db.PostLike.belongsTo(db.Post, { foreignKey: 'postId', onDelete: 'CASCADE' });
db.PostLike.belongsTo(db.User, { foreignKey: 'userId', onDelete: 'CASCADE' });

// Post ↔ View
db.PostView.belongsTo(db.Post, { foreignKey: 'postId', onDelete: 'CASCADE' });

// Comment ↔ Reply, Comment ↔ Like
db.Comment.belongsTo(db.Comment, { foreignKey: 'parentId', as: 'parent', onDelete: 'CASCADE' });
db.CommentLike.belongsTo(db.Comment, { foreignKey: 'commentId', onDelete: 'CASCADE' });
db.CommentLike.belongsTo(db.User, { foreignKey: 'userId', onDelete: 'CASCADE' });

// Notification
db.Notification.belongsTo(db.User, { foreignKey: 'userId',  as: 'user',  onDelete: 'CASCADE' });
db.Notification.belongsTo(db.User, { foreignKey: 'actorId', as: 'actor', onDelete: 'CASCADE' });
db.Notification.belongsTo(db.Post, { foreignKey: 'postId',  as: 'post',  onDelete: 'CASCADE' });

// ─── Sync ─────────────────────────────────────────────────────
db.sequelize.sync({ force: false })
    .then(() => migrate(sequelize, DataTypes, NOTIFICATION_TYPES))
    .then(() => {
        console.log('✅ Sequelize synchronized with database.');
    })
    .catch(err => {
        console.error('❌ Error syncing Sequelize with database:', err);
    });

module.exports = db;