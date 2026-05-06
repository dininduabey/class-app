const express = require("express");
const { individualSignup } = require("../controllers/registerController");
const { signin, forgotPassword, resetPassword } = require("../controllers/authController");
const router = express.Router();
const uploadCsv = require("../middlewares/uploadCSV");
const { bulkSignup } = require("../controllers/registerController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
// const { signup, signin } = require("../controllers/authController");

router.post("/signup", individualSignup);
router.post("/signin", signin);
router.post("/signup/bulk",authMiddleware, roleMiddleware("crew", "tutor"), uploadCsv.single("file"), bulkSignup);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;
