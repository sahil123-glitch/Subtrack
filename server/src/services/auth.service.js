const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const SALT_ROUNDS = 10;

async function register({ name, email, password, currency }) {
  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists');
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  // If two requests race past the check above, the unique index throws 11000 -> 409.
  return User.create({ name, email, passwordHash, currency });
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

  // Same message for "no such user" and "wrong password", so emails can't be probed.
  if (!passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  return user;
}

async function getUserById(id) {
  const user = await User.findById(id);
  if (!user) throw ApiError.unauthorized('Account no longer exists');
  return user;
}

function signToken(userId) {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: `${env.JWT_EXPIRES_DAYS}d` });
}

function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

module.exports = { register, login, getUserById, signToken, verifyToken };
