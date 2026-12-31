const express = require("express");
const router = express.Router();
const db = require("../Model/index.js");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const User = db.User;

router.use(async (req, res, next) => {
  try {
    // Support both: custom 'token' header and standard 'Authorization: Bearer' header
    let token = req.headers.token;

    if (!token && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7);
      }
    }

    if (!token) {
      return res.status(400).json({
        status: 400,
        message: "JWT token not provided.",
      });
    }

    // ✅ jwt.verify khud expiry check karta hai — agar expired ho toh
    // TokenExpiredError throw karta hai jo neeche catch hoga
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    if (!decodedToken) {
      return res.status(403).json({ status: 403, message: "Invalid JWT token" });
    }

    // Find the user by ID and email
    const user = await User.findOne({
      where: {
        id: decodedToken.user_id,
        email: decodedToken.email
      }
    });

    if (!user) {
      return res.status(403).json({ status: 403, message: "User does not exist" });
    }

    req.decodedToken = decodedToken;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error.name, error.message);

    // ✅ Token expired — clear message
    if (error.name === 'TokenExpiredError') {
      return res.status(403).json({
        status: 403,
        message: "JWT token has expired. Please login again."
      });
    }

    // ✅ Token invalid
    if (error.name === 'JsonWebTokenError') {
      return res.status(403).json({
        status: 403,
        message: "Invalid JWT token."
      });
    }

    return res.status(403).json({
      status: 403,
      message: "Invalid JWT token. Or session expired"
    });
  }
});

module.exports = router;