const express = require('express');
const db = require('../../Model/index.js');

const router = express.Router();

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const shorten = (value, max) => {
    const chars = [...String(value || '').replace(/\s+/g, ' ').trim()];
    return chars.length > max ? `${chars.slice(0, max - 1).join('').trim()}…` : chars.join('');
};

// GET /share/:postId
// Share kiya hua link. WhatsApp, Facebook waghera React ka page nahi chala sakte, is liye unhein
// title, text aur photo yahan se milte hain. Aam banda seedha post par chala jata hai.
router.get('/:postId', async (req, res) => {
    const site = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
    try {
        const id = Number(req.params.postId);
        const post = Number.isInteger(id) && id > 0
            ? await db.Post.findByPk(id, { include: [{ model: db.User, as: 'author', attributes: ['username'] }] })
            : null;
        if (!post) return res.redirect(site);

        // Live server par API_URL set karein (https wala), warna request se pata chal jata hai
        const api = (process.env.API_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
        const author = post.author?.username || 'Ideary';
        const title = shorten(post.title, 90) || `${author} on Ideary`;
        const target = `${site}/post/${post.id}`;
        const tags = {
            'og:site_name': 'Ideary',
            'og:type': 'article',
            'og:url': `${api}/share/${post.id}`,
            'og:title': title,
            'og:description': shorten(post.content, 200) || `Post by ${author}`
        };
        if (post.image) tags['og:image'] = `${api}/${post.image.replace(/\\/g, '/').replace(/^\/+/, '')}`;

        const meta = Object.entries(tags)
            .map(([name, value]) => `<meta property="${name}" content="${escapeHtml(value)}">`)
            .join('\n');
        return res.type('html').send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${meta}
<meta name="twitter:card" content="${post.image ? 'summary_large_image' : 'summary'}">
</head>
<body>
<a id="post" href="${escapeHtml(target)}">Open this post on Ideary</a>
<script>location.replace(document.getElementById('post').href)</script>
</body>
</html>`);
    } catch (err) {
        console.error('share page error:', err);
        return res.redirect(site);
    }
});

module.exports = router;
