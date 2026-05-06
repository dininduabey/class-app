const Message = require("../models/Message");
const User = require("../models/User");
const Student_Class = require("../models/Student_Class");
const Crew_Class = require("../models/Crew_Class");

const hasSharedClass = async (studentId, crewId) => {
  const studentClasses = await Student_Class.find({ user_id: studentId });
  const crewClasses = await Crew_Class.find({ user_id: crewId });

  if (!studentClasses.length || !crewClasses.length) {
    return false;
  }

  const studentClassIds = new Set(studentClasses.map((sc) => sc.class_id));
  return crewClasses.some((cc) => studentClassIds.has(cc.class_id));
};

const ensureChatAccess = async (currentUser, otherUserId) => {
  const otherUser = await User.findById(otherUserId).select("_id role archived");
  if (!otherUser || otherUser.archived) {
    return { error: { status: 404, message: "User not found" } };
  }

  const currentRole = String(currentUser.role).toLowerCase();
  const otherRole = String(otherUser.role).toLowerCase();

  if (!((currentRole === "student" && otherRole === "crew") || (currentRole === "crew" && otherRole === "student"))) {
    return { error: { status: 403, message: "Chat is only available between students and crew" } };
  }

  const studentId = currentRole === "student" ? currentUser.id : otherUser._id.toString();
  const crewId = currentRole === "crew" ? currentUser.id : otherUser._id.toString();

  const shared = await hasSharedClass(studentId, crewId);
  if (!shared) {
    return { error: { status: 403, message: "No shared class found" } };
  }

  return { otherUser };
};

exports.getChatHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const access = await ensureChatAccess(req.user, userId);
    if (access.error) {
      return res.status(access.error.status).json({ message: access.error.message });
    }

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId }
      ]
    }).sort({ createdAt: 1 });

    return res.status(200).json({ messages });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const receiverId = (req.body.receiverId || "").trim();
    const content = (req.body.content || "").trim();
    const imageUrl = req.file ? `/uploads/chat/${req.file.filename}` : "";
    const hasImage = Boolean(imageUrl);

    if (!receiverId || (!content && !hasImage)) {
      return res.status(400).json({ message: "Receiver and either content or image are required" });
    }

    const access = await ensureChatAccess(req.user, receiverId);
    if (access.error) {
      return res.status(access.error.status).json({ message: access.error.message });
    }

    const message = await Message.create({
      sender: req.user.id,
      receiver: receiverId,
      content,
      imageUrl,
      messageType: hasImage ? "image" : "text"
    });

    return res.status(201).json({ message: "Message sent", data: message });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.searchStudentForCrew = async (req, res) => {
  try {
    const studentId = (req.query.studentId || "").trim();
    if (!studentId) {
      return res.status(400).json({ message: "Student ID is required" });
    }

    const student = await User.findOne({
      user_id: studentId,
      role: "student",
      archived: false
    }).select("_id name email user_id");

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const shared = await hasSharedClass(student._id.toString(), req.user.id);
    if (!shared) {
      return res.status(403).json({ message: "No shared class found" });
    }

    return res.status(200).json({ student });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.getCrewForStudent = async (req, res) => {
  try {
    const studentClasses = await Student_Class.find({ user_id: req.user.id });
    const classIds = studentClasses.map((sc) => sc.class_id);

    if (!classIds.length) {
      return res.status(200).json({ crew: [] });
    }

    const crewClasses = await Crew_Class.find({ class_id: { $in: classIds } });
    const crewIds = [...new Set(crewClasses.map((cc) => cc.user_id))];

    if (!crewIds.length) {
      return res.status(200).json({ crew: [] });
    }

    const crew = await User.find({
      _id: { $in: crewIds },
      role: "crew",
      archived: false
    }).select("_id name email user_id");

    return res.status(200).json({ crew });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
