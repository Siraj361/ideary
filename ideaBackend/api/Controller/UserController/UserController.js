const db = require('../../Model/index.js');
const { Op } = require('sequelize');
const User = db.User;
const Follow = db.Follow;
const { addNotification, removeNotification } = require('../../Helper/notify.js');
const fs = require('fs');
const path = require('path');
const { normalizeFilePath } = require('../../Includes/function.js');

const normalizeUserPaths = (user) => {
    const userData = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
    if (userData.avatar) userData.avatar = normalizeFilePath(userData.avatar);
    if (userData.cover_photo) userData.cover_photo = normalizeFilePath(userData.cover_photo);
    return userData;
};

// Doosre users ko sirf wohi do jo profile ke malik ne dikhane ki ijazat di hai.
// Setting save na ho to email aur phone chhupe rehte hain.
const toPublicProfile = (userData) => {
    const {
        email, phone, address, birthdate, email_verify,
        privacy_settings, notification_settings,
        ...profile
    } = userData;
    if (privacy_settings?.showEmail === true) profile.email = email;
    if (privacy_settings?.showPhone === true) profile.phone = phone;
    return profile;
};

// Helper function to save base64 image
const saveBase64Image = (base64String, fieldName) => {
    try {
        if (!base64String || !base64String.includes('base64,')) {
            return null;
        }

        // Extract base64 content
        const base64Data = base64String.split(',')[1];
        const buffer = Buffer.from(base64Data, 'base64');

        // Create directory if it doesn't exist
        const uploadDir = 'uploads/profiles';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        // Generate filename
        const filename = `${fieldName}-${Date.now()}.png`;
        const filepath = path.join(uploadDir, filename);

        // Write file
        fs.writeFileSync(filepath, buffer);
        console.log(`✅ Saved ${fieldName}:`, filepath);

        return normalizeFilePath(filepath);
    } catch (err) {
        console.error(`❌ Error saving ${fieldName}:`, err);
        return null;
    }
};

const getUserById = async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Handle undefined or invalid userId
        if (!userId || userId === 'undefined' || isNaN(userId)) {
            return res.status(400).json({ error: 'Invalid user ID. Use /api/users/me for current user.' });
        }
        
        const user = await User.findByPk(userId, {
            attributes: { exclude: ['password'] }
        });
        if (!user) return res.status(404).json({ error: 'User not found' });

        const userData = normalizeUserPaths(user);
        const isOwner = user.id === req.decodedToken.user_id;
        res.status(200).json(isOwner ? userData : toPublicProfile(userData));
    } catch (err) {
        console.error('Get user error:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

// GET /api/users/search?q=ali  (nayi chat shuru karne ke liye)
const searchUsers = async (req, res) => {
    try {
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        if (!q) return res.status(200).json({ users: [] });

        const users = await User.findAll({
            where: {
                id: { [Op.ne]: req.decodedToken.user_id },
                username: { [Op.like]: `%${q.replace(/[\\%_]/g, '\\$&')}%` }
            },
            attributes: ['id', 'username', 'avatar', 'is_online'],
            order: [['username', 'ASC']],
            limit: 10
        });
        res.status(200).json({ users: users.map(normalizeUserPaths) });
    } catch (err) {
        console.error('Search users error:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getMe = async (req, res) => {
    try {
        const userId = req.decodedToken.user_id;
        const user = await User.findByPk(userId, {
            attributes: { exclude: ['password'] }
        });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.status(200).json(normalizeUserPaths(user));
    } catch (err) {
        console.error('Get me error:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

const updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const loggedInUserId = req.decodedToken.user_id;

        if (parseInt(userId, 10) !== loggedInUserId) {
            return res.status(403).json({ error: 'You can only update your own profile' });
        }

        console.log('=== UPDATE USER START ===');
        console.log('Received body keys:', Object.keys(req.body));

        const updateData = {};
        const allowedFields = [
            'username', 'email', 'phone', 'first_name', 'last_name', 
            'nationality', 'bio', 'birthdate', 'address', 'country', 
            'city', 'privacy_settings', 'notification_settings', 'is_online'
        ];

        // 1. Map regular text fields
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined && req.body[field] !== null) {
                updateData[field] = req.body[field];
            }
        });

        // 2. Handle File uploads (from multer)
        if (req.files) {
            console.log('Multer files received:', Object.keys(req.files));
            if (req.files['avatar']) {
                updateData.avatar = normalizeFilePath(req.files['avatar'][0].path); 
            }
            if (req.files['coverImage']) {
                updateData.cover_photo = normalizeFilePath(req.files['coverImage'][0].path); 
            }
        }

        // 3. Handle base64 images (from frontend)
        if (req.body.avatar && req.body.avatar.includes('base64')) {
            console.log('Processing base64 avatar...');
            const avatarPath = saveBase64Image(req.body.avatar, 'avatar');
            if (avatarPath) {
                updateData.avatar = avatarPath;
            }
        }

        if (req.body.coverImage && req.body.coverImage.includes('base64')) {
            console.log('Processing base64 coverImage...');
            const coverPath = saveBase64Image(req.body.coverImage, 'coverImage');
            if (coverPath) {
                updateData.cover_photo = coverPath;
            }
        }

        console.log('Update data to save:', Object.keys(updateData));

        // 4. Update Database
        if (Object.keys(updateData).length > 0) {
            const [affectedRows] = await User.update(updateData, {
                where: { id: userId }
            });
            console.log('Database updated. Affected rows:', affectedRows);
        }

        // 5. Fetch updated user
        const updatedUser = await User.findByPk(userId, {
            attributes: { exclude: ['password'] }
        });

        console.log('=== UPDATE USER END ===');

        res.status(200).json({
            message: 'Profile updated successfully',
            user: normalizeUserPaths(updatedUser)
        });

    } catch (err) {
        console.error('Update user error:', err);
        res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
};

const updateMe = async (req, res) => {
    try {
        const userId = req.decodedToken.user_id;

        const updateData = {};
        const allowedFields = [
            'username', 'email', 'phone', 'first_name', 'last_name', 
            'nationality', 'bio', 'birthdate', 'address', 'country', 
            'city', 'privacy_settings', 'notification_settings', 'is_online'
        ];

        // 1. Map regular text fields
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined && req.body[field] !== null) {
                updateData[field] = req.body[field];
            }
        });

        // 2. Handle File uploads (from multer)
        if (req.files) {
            if (req.files['avatar']) {
                updateData.avatar = normalizeFilePath(req.files['avatar'][0].path); 
            }
            if (req.files['coverImage']) {
                updateData.cover_photo = normalizeFilePath(req.files['coverImage'][0].path); 
            }
        }

        // 3. Handle base64 images (from frontend)
        if (req.body.avatar && req.body.avatar.includes('base64')) {
            const avatarPath = saveBase64Image(req.body.avatar, 'avatar');
            if (avatarPath) {
                updateData.avatar = avatarPath;
            }
        }

        if (req.body.coverImage && req.body.coverImage.includes('base64')) {
            const coverPath = saveBase64Image(req.body.coverImage, 'coverImage');
            if (coverPath) {
                updateData.cover_photo = coverPath;
            }
        }

        // 4. Update Database
        if (Object.keys(updateData).length > 0) {
            await User.update(updateData, {
                where: { id: userId }
            });
        }

        // 5. Fetch updated user
        const updatedUser = await User.findByPk(userId, {
            attributes: { exclude: ['password'] }
        });

        res.status(200).json({
            message: 'Profile updated successfully',
            user: normalizeUserPaths(updatedUser)
        });

    } catch (err) {
        console.error('Update me error:', err);
        res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
};

const toggleFollowUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const followerId = req.decodedToken.user_id;
        const followingId = parseInt(userId, 10);

        if (followerId === followingId) {
            return res.status(400).json({ error: 'You cannot follow yourself' });
        }

        if (!followingId || !(await User.findByPk(followingId, { attributes: ['id'] }))) {
            return res.status(404).json({ error: 'User not found' });
        }

        const notification = { userId: followingId, actorId: followerId, type: 'follow' };
        const existingFollow = await Follow.findOne({
            where: {
                followerId,
                followingId
            }
        });

        if (existingFollow) {
            await existingFollow.destroy();
            await User.increment({ followers: -1 }, { where: { id: followingId } });
            await User.increment({ following: -1 }, { where: { id: followerId } });
            await removeNotification(notification);
            return res.status(200).json({ message: 'Unfollowed user', isFollowing: false });
        }

        await Follow.create({ followerId, followingId });
        await User.increment({ followers: 1 }, { where: { id: followingId } });
        await User.increment({ following: 1 }, { where: { id: followerId } });
        await addNotification(notification);
        res.status(200).json({ message: 'Followed user', isFollowing: true });
    } catch (err) {
        console.error('Toggle follow error:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getUserFollowers = async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await User.findByPk(userId, {
            attributes: { exclude: ['password'] },
            include: [
                {
                    model: User,
                    as: 'Followers',
                    attributes: ['id', 'username', 'avatar', 'is_online']
                }
            ]
        });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.status(200).json({ followers: user.Followers || [] });
    } catch (err) {
        console.error('Get followers error:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getUserFollowing = async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await User.findByPk(userId, {
            attributes: { exclude: ['password'] },
            include: [
                {
                    model: User,
                    as: 'Following',
                    attributes: ['id', 'username', 'avatar', 'is_online']
                }
            ]
        });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.status(200).json({ following: user.Following || [] });
    } catch (err) {
        console.error('Get following error:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = {
    getUserById,
    getMe,
    searchUsers,
    updateUser,
    updateMe,
    toggleFollowUser,
    getUserFollowers,
    getUserFollowing
};
