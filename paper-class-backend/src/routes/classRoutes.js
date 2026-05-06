const express = require("express");
const router = express.Router();
const classController = require("../controllers/classController");
const paperController = require("../controllers/paperController");
const uploadFile = require("../middlewares/uploadFile");
const uploadCsv = require("../middlewares/uploadCsv");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

// Get all classes (tutor only)
router.get(
  "/classes",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.getClasses
);

// Get dashboard stats (tutor only)
router.get(
  "/dashboard",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.getDashboard
);

// Get single class by ID (tutor only)
router.get(
  "/class/:id",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.getClassById
);

// Search student by ID within a class (tutor only)
router.get(
  "/class/:id/students/search",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.searchStudentById
);

// Assign student to a class (tutor only)
router.post(
  "/class/:id/students/assign",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.assignStudentToClass
);

// Search crew by ID within a class (tutor only)
router.get(
  "/class/:id/crew/search",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.searchCrewById
);

// Assign crew to a class (tutor only)
router.post(
  "/class/:id/crew/assign",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.assignCrewToClass
);

// Get papers for a class (tutor or crew)
router.get(
  "/class/:id/papers",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  paperController.getPapersByClass
);

// Create paper for a class (tutor only)
router.post(
  "/class/:id/papers",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  uploadFile.fields([
    { name: "paper", maxCount: 1 },
    { name: "answersheet", maxCount: 1 }
  ]),
  paperController.createPaper
);

// Create class (tutor only)
router.post(
  "/class",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.createClass
);

// Edit class (tutor only)
router.put(
  "/class/:id",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.editClass
);

// Toggle forum for class (tutor only)
router.patch(
  "/class/:id/forum",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.toggleForum
);

// Archive class (tutor only)
router.patch(
  "/class/:id/archive",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.archiveClass
);

// Update answer sheet (tutor or crew)
router.patch(
  "/papers/:paperId/answersheet",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  uploadFile.single("answersheet"),
  paperController.updateAnswerSheet
);

// Toggle answer sheet visibility (tutor or crew)
router.patch(
  "/papers/:paperId/answersheet/visibility",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  paperController.setAnswerSheetVisibility
);

// Delete paper (tutor or crew)
router.delete(
  "/papers/:paperId",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  paperController.deletePaper
);

// Update paper (tutor or crew)
router.put(
  "/papers/:paperId",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  uploadFile.fields([
    { name: "paper", maxCount: 1 },
    { name: "answersheet", maxCount: 1 }
  ]),
  paperController.updatePaper
);

// Get marks for a paper (tutor or crew)
router.get(
  "/papers/:paperId/marks",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  paperController.getPaperMarks
);

// Save or update one student's marks for a paper (tutor or crew)
router.put(
  "/papers/:paperId/marks",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  paperController.upsertPaperMark
);

// Bulk upload paper marks via CSV with headers: index,marks (tutor or crew)
router.post(
  "/papers/:paperId/marks/bulk",
  authMiddleware,
  roleMiddleware("tutor", "crew"),
  uploadCsv.single("file"),
  paperController.bulkUploadPaperMarks
);

// Delete class (tutor only)
router.delete(
  "/class/:id",
  authMiddleware,
  roleMiddleware("tutor"),
  classController.deleteClass
);

module.exports = router;
