const User = require("../models/User");
const Class = require("../models/Class");
const Crew_Class = require("../models/Crew_Class");

exports.getDashboard = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const crew = {
            id: user._id,
            user_id: user.user_id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        const district = {
            name: user.district
        };

        const crewClasses = await Crew_Class.find({ user_id: user._id.toString() });
        const classIds = crewClasses.map((cc) => cc.class_id);

        const classDocs = await Class.find({
            _id: { $in: classIds },
            archived: false
        }).select("name current_week");

        const classes = classDocs.map((cls) => ({
            id: cls._id.toString(),
            name: cls.name,
            current_week: cls.current_week
        }));

        return res.status(200).json({
            crew,
            district,
            classes,
            chatWindows: [],
            announcements: []
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

exports.addToCrew = async (req, res) => {
    try {
        const { user_id, _id } = req.body;

        // Check user exists
        const user = await User.findOne({ user_id });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Update role
        user.role = "crew";
        await user.save();

        res.status(200).json({
            message: "User role updated successfully",
            user
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getCrewClasses = async (req, res) => {
    try {
        const crewClasses = await Crew_Class.find({ user_id: req.user.id });
        const classIds = crewClasses.map((cc) => cc.class_id);

        if (classIds.length === 0) {
            return res.status(200).json({ classes: [] });
        }

        const classes = await Class.find({ _id: { $in: classIds } }).sort({ createdAt: -1 });

        return res.status(200).json({ classes });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

