const jwt = require("jsonwebtoken");
const User = require("../models/User");

const notAuthorized = (res) =>
  res.status(401).json({
    success: false,
    message: "Not authorized, token missing or invalid",
  });

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const match =
    typeof authorization === "string"
      ? authorization.match(/^Bearer\s+(\S+)$/i)
      : null;

  if (!match) {
    return notAuthorized(res);
  }

  let decoded;
  try {
    decoded = jwt.verify(match[1], process.env.JWT_SECRET);
  } catch (error) {
    return notAuthorized(res);
  }

  if (typeof decoded !== "object" || !decoded.id) {
    return notAuthorized(res);
  }

  try {
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return notAuthorized(res);
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = { protect };
