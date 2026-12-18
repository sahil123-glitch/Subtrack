const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { setAuthCookie, clearAuthCookie } = require('../utils/authCookie');

// Controllers only translate HTTP <-> service calls. The logic lives in the service.

const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.valid.body);
  setAuthCookie(res, authService.signToken(user.id));
  res.status(201).json({ user });
});

const login = asyncHandler(async (req, res) => {
  const user = await authService.login(req.valid.body);
  setAuthCookie(res, authService.signToken(user.id));
  res.json({ user });
});

const logout = (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
};

const me = asyncHandler(async (req, res) => {
  const user = await authService.getUserById(req.user.id);
  res.json({ user });
});

module.exports = { register, login, logout, me };
