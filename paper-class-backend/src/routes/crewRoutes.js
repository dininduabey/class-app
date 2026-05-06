const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const crewController = require("../controllers/crewController");
const classController = require("../controllers/classController");

const router = express.Router();

router.get(
  "/dashboard",
  authMiddleware,
  roleMiddleware("crew"),
  crewController.getDashboard
);

// Get classes for crew
router.get(
  "/classes",
  authMiddleware,
  roleMiddleware("crew"),
  crewController.getCrewClasses
);

// Get single class by ID (crew only)
router.get(
  "/class/:id",
  authMiddleware,
  roleMiddleware("crew"),
  classController.getClassByIdForCrew
);

// Search student by ID within a class (crew only)
router.get(
  "/class/:id/students/search",
  authMiddleware,
  roleMiddleware("crew"),
  classController.searchStudentById
);

// Assign student to a class (crew only)
router.post(
  "/class/:id/students/assign",
  authMiddleware,
  roleMiddleware("crew"),
  classController.assignStudentToClass
);

module.exports = router;
