const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs/promises');

const DIR = path.join(__dirname, '..', 'uploads', 'posts');
const MAX_MB = 10;

// File ka naam ya mimetype client badal sakta hai, is liye asal type file ke andar se dekho
const detectType = (buffer) => {
    if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
    if (/^GIF8[79]a$/.test(buffer.toString('latin1', 0, 6))) return 'gif';
    if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'webp';
    return null;
};

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 }
}).single('image');

// Middleware: image na ho to bhi chalta hai (JSON request bhi)
const readPostImage = (req, res, next) => {
    upload(req, res, (err) => {
        if (err) {
            const error = err.code === 'LIMIT_FILE_SIZE' ? `Image ${MAX_MB}MB se bari hai` : 'Image upload nahi hui';
            return res.status(400).json({ error });
        }
        if (req.file) {
            req.file.type = detectType(req.file.buffer);
            if (!req.file.type) return res.status(400).json({ error: 'Sirf JPG, PNG, GIF ya WEBP image lag sakti hai' });
        }
        next();
    });
};

// Database mein rakhne wala path return karta hai
const savePostImage = async (file) => {
    const name = `${crypto.randomUUID()}.${file.type}`;
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(path.join(DIR, name), file.buffer);
    return `uploads/posts/${name}`;
};

const deletePostImage = async (image) => {
    if (!image) return;
    try {
        await fs.unlink(path.join(DIR, path.basename(image)));
    } catch (err) {
        if (err.code !== 'ENOENT') console.error('deletePostImage error:', err.message);
    }
};

module.exports = { readPostImage, savePostImage, deletePostImage };
