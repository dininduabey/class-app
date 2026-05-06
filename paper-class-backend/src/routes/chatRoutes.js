const express = require("express");
const router = express.Router();
const auth = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");
const uploadChatImage = require("../middlewares/uploadChatImage");
const {
	getChatHistory,
	sendMessage,
	searchStudentForCrew,
	getCrewForStudent
} = require("../controllers/chatController");

const handleChatImageUpload = (req, res, next) => {
	uploadChatImage.single("image")(req, res, (error) => {
		if (error) {
			return res.status(400).json({ message: error.message || "Invalid image upload" });
		}
		next();
	});
};

router.get(
	"/:userId",
	auth,
	roleMiddleware("student", "crew"),
	getChatHistory
);

router.post(
	"/send",
	auth,
	roleMiddleware("student", "crew"),
	handleChatImageUpload,
	sendMessage
);

router.get(
	"/crew/search",
	auth,
	roleMiddleware("crew"),
	searchStudentForCrew
);

router.get(
	"/student/crew",
	auth,
	roleMiddleware("student"),
	getCrewForStudent
);

module.exports = router;
