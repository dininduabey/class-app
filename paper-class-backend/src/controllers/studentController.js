const User = require("../models/User");
const Class = require("../models/Class");
const Student_Class = require("../models/Student_Class");
const Paper = require("../models/Paper");
const PaperStudent = require("../models/Paper_Student");
const bcrypt = require("bcryptjs");

exports.getStudentClasses = async (req, res) => {
    try {
        const studentId = req.user.id;

        const studentClasses = await Student_Class.find({ user_id: studentId });
        const classIds = studentClasses.map((sc) => sc.class_id);

        if (classIds.length === 0) {
            return res.status(200).json({ classes: [] });
        }

        const classes = await Class.find({ _id: { $in: classIds } }).sort({ createdAt: -1 });

        const classesWithCount = await Promise.all(
            classes.map(async (cls) => {
                const studentCount = await Student_Class.countDocuments({ class_id: cls._id.toString() });
                return {
                    ...cls.toObject(),
                    student_count: studentCount,
                };
            })
        );

        res.status(200).json({ classes: classesWithCount });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getStudentClassDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const studentId = req.user.id;

        const tution_class = await Class.findById(id);
        if (!tution_class) {
            return res.status(404).json({ message: "Class not found" });
        }

        const enrollment = await Student_Class.findOne({ class_id: id, user_id: studentId });
        if (!enrollment) {
            return res.status(403).json({ message: "Not enrolled in this class" });
        }

        const papers = await Paper.find({ class_id: id }).sort({ createdAt: -1 });

        const papersWithRanking = await Promise.all(
            papers.map(async (paper) => {
                const records = await PaperStudent.find({
                    paper_id: paper._id.toString(),
                    marks_obtained: { $ne: null }
                });

                let rank = null;
                let studentMarks = null;
                const totalRanked = records.length;

                const studentRecord = records.find(
                    (record) => record.student_id === studentId
                );

                if (studentRecord && typeof studentRecord.marks_obtained === "number") {
                    studentMarks = studentRecord.marks_obtained;
                    const higherCount = records.filter(
                        (record) => (record.marks_obtained ?? -Infinity) > studentMarks
                    ).length;
                    rank = higherCount + 1;
                }

                return {
                    ...paper.toObject(),
                    answersheet_url: paper.show_answersheet ? paper.answersheet_url : null,
                    ranking: {
                        rank,
                        total: totalRanked,
                        marks: studentMarks
                    }
                };
            })
        );

        res.status(200).json({
            class: tution_class,
            papers: papersWithRanking
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.archiveStudent = async (req, res) => {
    try {
        const { user_id } = req.body;

        const user = await User.findOne({ user_id });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        // Archive Student
        user.archived = true;
        await user.save();
        res.status(200).json({
            message: "Student archived successfully",
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

exports.changePassword = async (req, res) => {
    try {
        const { _id, newPassword } = req.body;

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        const user = await User.findById(_id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        user.password = hashedPassword;
        await user.save();
        res.status(200).json({
            message: "Password changed successfully",
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}