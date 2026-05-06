const Class = require("../models/Class");
const Student_Class = require("../models/Student_Class");
const Crew_Class = require("../models/Crew_Class");
const User = require("../models/User");

const ensureClassAccess = async (classId, user) => {
    const tution_class = await Class.findById(classId);
    if (!tution_class) {
        return { error: { status: 404, message: "Class not found" } };
    }

    if (user.role === "tutor") {
        if (tution_class.teacher_id !== user.id) {
            return { error: { status: 403, message: "Not authorized to access this class" } };
        }
    } else if (user.role === "crew") {
        const crewUser = await User.findById(user.id);
        if (!crewUser) {
            return { error: { status: 403, message: "Not authorized to access this class" } };
        }

        const assigned = await Crew_Class.findOne({
            class_id: tution_class._id.toString(),
            user_id: crewUser._id.toString()
        });

        if (!assigned) {
            return { error: { status: 403, message: "Not authorized to access this class" } };
        }
    } else {
        return { error: { status: 403, message: "Not authorized to access this class" } };
    }

    return { tution_class };
};

const buildClassDetails = async (classId) => {
    const tution_class = await Class.findById(classId);

    const studentClasses = await Student_Class.find({ class_id: classId });
    const studentIds = studentClasses.map(sc => sc.user_id);

    const students = await User.find({
        _id: { $in: studentIds },
        archived: false
    }).select('name email user_id phone');

    const crewClasses = await Crew_Class.find({ class_id: classId });
    const crewIds = crewClasses.map(cc => cc.user_id);

    const crew = await User.find({
        _id: { $in: crewIds },
        role: 'crew',
        archived: false
    }).select('name email user_id phone');

    return { tution_class, students, crew };
};

exports.getClasses = async (req, res) => {
    try {
        const teacher_id = req.user.id;
        
        const classes = await Class.find({ teacher_id })
            .sort({ createdAt: -1 });

        // Get student count for each class
        const classesWithCount = await Promise.all(classes.map(async (cls) => {
            const studentCount = await Student_Class.countDocuments({ class_id: cls._id });
            return {
                ...cls.toObject(),
                student_count: studentCount
            };
        }));

        res.status(200).json({
            classes: classesWithCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getClassById = async (req, res) => {
    try {
        const { id } = req.params;

        const access = await ensureClassAccess(id, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        const details = await buildClassDetails(id);

        res.status(200).json({
            class: details.tution_class,
            students: details.students,
            crew: details.crew,
            student_count: details.students.length
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getClassByIdForCrew = async (req, res) => {
    try {
        const { id } = req.params;

        const access = await ensureClassAccess(id, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        const details = await buildClassDetails(id);

        res.status(200).json({
            class: details.tution_class,
            students: details.students,
            crew: details.crew,
            student_count: details.students.length
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.searchStudentById = async (req, res) => {
    try {
        const { id } = req.params;
        const studentId = (req.query.studentId || "").trim();

        if (!studentId) {
            return res.status(400).json({ message: "Student ID is required" });
        }

        const access = await ensureClassAccess(id, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        if (access.tution_class.archived) {
            return res.status(400).json({ message: "Class is archived" });
        }

        const student = await User.findOne({
            user_id: studentId,
            role: "student",
            archived: false
        }).select("name email user_id phone");

        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        const existing = await Student_Class.findOne({
            class_id: id,
            user_id: student._id.toString()
        });

        res.status(200).json({
            student,
            assigned: Boolean(existing)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.assignStudentToClass = async (req, res) => {
    try {
        const { id } = req.params;
        const studentId = (req.body.studentId || "").trim();

        if (!studentId) {
            return res.status(400).json({ message: "Student ID is required" });
        }

        const access = await ensureClassAccess(id, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        if (access.tution_class.archived) {
            return res.status(400).json({ message: "Class is archived" });
        }

        const student = await User.findOne({
            user_id: studentId,
            role: "student",
            archived: false
        }).select("name email user_id phone");

        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        const existing = await Student_Class.findOne({
            class_id: id,
            user_id: student._id.toString()
        });

        if (existing) {
            return res.status(409).json({ message: "Student already assigned to this class" });
        }

        await Student_Class.create({
            user_id: student._id.toString(),
            class_id: id
        });

        res.status(201).json({
            message: "Student assigned successfully",
            student
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.searchCrewById = async (req, res) => {
    try {
        const { id } = req.params;
        const crewId = (req.query.crewId || "").trim();

        if (!crewId) {
            return res.status(400).json({ message: "Crew ID is required" });
        }

        const access = await ensureClassAccess(id, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        if (access.tution_class.archived) {
            return res.status(400).json({ message: "Class is archived" });
        }

        const crewMember = await User.findOne({
            user_id: crewId,
            role: "crew",
            archived: false
        }).select("name email user_id phone district");

        if (!crewMember) {
            return res.status(404).json({ message: "Crew not found" });
        }

        if (crewMember.district && access.tution_class.district && crewMember.district !== access.tution_class.district) {
            return res.status(400).json({ message: "Crew belongs to a different district" });
        }

        const existing = await Crew_Class.findOne({
            class_id: id,
            user_id: crewMember._id.toString()
        });

        res.status(200).json({
            crew: crewMember,
            assigned: Boolean(existing)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.assignCrewToClass = async (req, res) => {
    try {
        const { id } = req.params;
        const crewId = (req.body.crewId || "").trim();

        if (!crewId) {
            return res.status(400).json({ message: "Crew ID is required" });
        }

        const access = await ensureClassAccess(id, req.user);
        if (access.error) {
            return res.status(access.error.status).json({ message: access.error.message });
        }

        if (access.tution_class.archived) {
            return res.status(400).json({ message: "Class is archived" });
        }

        const crewMember = await User.findOne({
            user_id: crewId,
            role: "crew",
            archived: false
        }).select("name email user_id phone district");

        if (!crewMember) {
            return res.status(404).json({ message: "Crew not found" });
        }

        if (crewMember.district && access.tution_class.district && crewMember.district !== access.tution_class.district) {
            return res.status(400).json({ message: "Crew belongs to a different district" });
        }

        const existing = await Crew_Class.findOne({
            class_id: id,
            user_id: crewMember._id.toString()
        });

        if (existing) {
            return res.status(409).json({ message: "Crew already assigned to this class" });
        }

        await Crew_Class.create({
            user_id: crewMember._id.toString(),
            class_id: id
        });

        res.status(201).json({
            message: "Crew assigned successfully",
            crew: crewMember
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getDashboard = async (req, res) => {
    try {
        const teacher_id = req.user.id;
        
        // Get all classes for this tutor
        const allClasses = await Class.find({ teacher_id });
        const activeClasses = allClasses.filter(c => !c.archived);
        const archivedClasses = allClasses.filter(c => c.archived);
        
        // Get total students across all classes
        const studentClasses = await Student_Class.find({
            class_id: { $in: allClasses.map(c => c._id) }
        });
        
        // Get unique districts
        const districts = [...new Set(allClasses.map(c => c.district))];
        
        res.status(200).json({
            totalDistricts: districts.length,
            totalCrews: 0, // Add crew logic if needed
            totalClasses: allClasses.length,
            activeClasses: activeClasses.length,
            archivedClasses: archivedClasses.length,
            totalStudents: studentClasses.length,
            classes: activeClasses.slice(0, 5), // Recent 5 classes
            recentAssignments: [],
            announcements: []
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createClass = async (req, res) => {
    try {
        const { name, year, district, subject, description } = req.body;
        
        // Get teacher_id from authenticated user
        const teacher_id = req.user.id;

        const tution_class = await Class.create({
            teacher_id,
            name,
            year,
            district,
            subject,
            description
        });

        res.status(201).json({
            message: "Class created successfully",
            class: tution_class
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

exports.archiveClass = async (req, res) => {
    try {
        const { id } = req.params;

        const tution_class = await Class.findById(id);
        if (!tution_class) {
            return res.status(404).json({ message: "Class not found" });
        }
        
        // Verify teacher owns this class
        if (tution_class.teacher_id !== req.user.id) {
            return res.status(403).json({ message: "Not authorized to archive this class" });
        }

        // Archive Class
        tution_class.archived = true;
        await tution_class.save();

        res.status(200).json({
            message: "Class archived successfully",
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

exports.editClass = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, year, district, subject, description } = req.body;
        
        const tution_class = await Class.findById(id);
        if (!tution_class) {
            return res.status(404).json({ message: "Class not found" });
        }
        
        // Verify teacher owns this class
        if (tution_class.teacher_id !== req.user.id) {
            return res.status(403).json({ message: "Not authorized to edit this class" });
        }
        
        // Update Class details
        if (name) tution_class.name = name;
        if (year) tution_class.year = year;
        if (district) tution_class.district = district;
        if (subject) tution_class.subject = subject;
        if (description !== undefined) tution_class.description = description;
        
        await tution_class.save();

        res.status(200).json({
            message: "Class updated successfully",
            class: tution_class
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

exports.toggleForum = async (req, res) => {
    try {
        const { id } = req.params;
        const { enabled } = req.body;

        if (typeof enabled !== "boolean") {
            return res.status(400).json({ message: "Enabled must be a boolean" });
        }

        const tution_class = await Class.findById(id);
        if (!tution_class) {
            return res.status(404).json({ message: "Class not found" });
        }

        if (tution_class.teacher_id !== req.user.id) {
            return res.status(403).json({ message: "Not authorized to update this class" });
        }

        tution_class.forum_enabled = enabled;
        await tution_class.save();

        return res.status(200).json({
            message: "Forum settings updated",
            class: tution_class
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

exports.deleteClass = async (req, res) => {
    try {
        const { id } = req.params;
        const tution_class = await Class.findById(id);
        if (!tution_class) {
            return res.status(404).json({ message: "Class not found" });
        }
        
        // Verify teacher owns this class
        if (tution_class.teacher_id !== req.user.id) {
            return res.status(403).json({ message: "Not authorized to delete this class" });
        }
        
        await Class.findByIdAndDelete(id);

        res.status(200).json({
            message: "Class deleted successfully",
        });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
}