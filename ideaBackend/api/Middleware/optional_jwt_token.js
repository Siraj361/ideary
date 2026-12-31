const jwt = require('jsonwebtoken');

// Public routes ke liye: token ho to user pehchano, na ho to guest samjho
module.exports = (req, res, next) => {
    const header = req.headers.authorization;
    const token = req.headers.token || (header?.startsWith('Bearer ') ? header.slice(7) : null);
    if (token) {
        try {
            req.decodedToken = jwt.verify(token, process.env.JWT_SECRET);
        } catch {
            // ghalat ya expired token = guest
        }
    }
    next();
};
