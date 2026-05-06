const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const studentController = require("../controllers/studentController");

const router = express.Router();

// Get classes for student
router.get(
  "/classes",
  authMiddleware,
  roleMiddleware("student"),
  studentController.getStudentClasses
);

// Get single class details for student
router.get(
  "/class/:id",
  authMiddleware,
  roleMiddleware("student"),
  studentController.getStudentClassDetails
);

module.exports = router;
