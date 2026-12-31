const jwt = require('jsonwebtoken');
const sendMail = require('../Utils/mailer.js');

const createJWTToken = (user_id, email) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured in the environment');
  }
  return jwt.sign({ user_id, email }, process.env.JWT_SECRET, { expiresIn: '1h' });
};

const generateReferralLink = (token) => {
  return `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
};

const generateResetCode = () => {
  return Math.floor(100000 + Math.random() * 900000); // 6-digit
};

const normalizeFilePath = (filePath) => {
  return typeof filePath === 'string' ? filePath.replace(/\\/g, '/') : filePath;
};

module.exports = {
  createJWTToken,
  generateReferralLink,
  generateResetCode,
  sendMail,
  normalizeFilePath,
};
