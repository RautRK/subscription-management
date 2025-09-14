import { getMe } from "../services/userService.js";

export const UserController = {
  getMe: async (req, res, next) => {
    try {
      const out = await getMe(req.user.sub);
      res.json(out);
    } catch (e) { next(e); }
  },

  adminPanel: async (_req, res, next) => {
    try {
      res.json({ message: "Welcome, admin!" });
    } catch (e) { next(e); }
  },
};
