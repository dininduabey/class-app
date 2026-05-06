module.exports = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(403).json({ message: "Role not available" });
    }

    const currentRole = String(req.user.role).toLowerCase();
    const normalizedAllowedRoles = allowedRoles.map((role) =>
      String(role).toLowerCase()
    );

    if (!normalizedAllowedRoles.includes(currentRole)) {
      return res.status(403).json({ message: "Access denied" });
    }

    next();
  };
};
