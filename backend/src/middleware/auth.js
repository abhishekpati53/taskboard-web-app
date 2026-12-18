const jwt = require("jsonwebtoken");
const User = require("../models/User");
const config = require("../config/env");

async function protect(req, res, next) {
  try {
    const token = req.cookies && req.cookies[config.COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET);
    } catch (_err) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }

    const user = await User.findById(decoded.id).select("_id name email createdAt updatedAt");
    if (!user) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { protect };
