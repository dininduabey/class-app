const Class = require("../models/Class");
const Paper = require("../models/Paper");
const User = require("../models/User");
const Crew_Class = require("../models/Crew_Class");
const Student_Class = require("../models/Student_Class");
const PaperStudent = require("../models/Paper_Student");
const csv = require("csv-parser");
const { Readable } = require("node:stream");

const ensureClassAccess = async (req, tution_class) => {
	if (req.user.role === "tutor") {
		if (tution_class.teacher_id !== req.user.id) {
			return { allowed: false, message: "Not authorized to access this class" };
		}
		return { allowed: true };
	}

	if (req.user.role === "crew") {
		const crewUser = await User.findById(req.user.id);
		if (!crewUser) {
			return { allowed: false, message: "Not authorized to access this class" };
		}

		const assigned = await Crew_Class.findOne({
			class_id: tution_class._id.toString(),
			user_id: crewUser._id.toString()
		});

		if (!assigned) {
			return { allowed: false, message: "Not authorized to access this class" };
		}

		return { allowed: true };
	}

	return { allowed: false, message: "Not authorized to access this class" };
};

const loadPaperWithAccess = async (req, paperId) => {
	const paper = await Paper.findById(paperId);
	if (!paper) {
		return { error: { status: 404, message: "Paper not found" } };
	}

	const tution_class = await Class.findById(paper.class_id);
	if (!tution_class) {
		return { error: { status: 404, message: "Class not found" } };
	}

	const access = await ensureClassAccess(req, tution_class);
	if (!access.allowed) {
		return { error: { status: 403, message: access.message } };
	}

	return { paper, tution_class };
};

const getClassStudentsMap = async (classId) => {
	const enrollments = await Student_Class.find({ class_id: classId });
	const studentIds = enrollments.map((enrollment) => enrollment.user_id);

	if (!studentIds.length) {
		return new Map();
	}

	const students = await User.find({
		_id: { $in: studentIds },
		role: "student"
	}).select("_id user_id name email");

	const byIndex = new Map();
	students.forEach((student) => {
		byIndex.set(student.user_id, student);
	});

	return byIndex;
};

const parseCsvRows = (buffer) => {
	return new Promise((resolve, reject) => {
		const rows = [];

		Readable.from(buffer)
			.pipe(csv())
			.on("data", (row) => rows.push(row))
			.on("end", () => resolve(rows))
			.on("error", reject);
	});
};

exports.getPapersByClass = async (req, res) => {
	try {
		const { id } = req.params;
		const tution_class = await Class.findById(id);

		if (!tution_class) {
			return res.status(404).json({ message: "Class not found" });
		}

		const access = await ensureClassAccess(req, tution_class);
		if (!access.allowed) {
			return res.status(403).json({ message: access.message });
		}

		const papers = await Paper.find({ class_id: id }).sort({ createdAt: -1 });

		res.status(200).json({ papers });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

exports.createPaper = async (req, res) => {
	try {
		const { id } = req.params;
		const { title, week } = req.body;

		const paperFile = req.files?.paper?.[0];
		const answerSheetFile = req.files?.answersheet?.[0];

		if (!title || !paperFile) {
			return res.status(400).json({ message: "Title and paper file are required" });
		}

		if (!week) {
			return res.status(400).json({ message: "Week is required" });
		}

		const tution_class = await Class.findById(id);
		if (!tution_class) {
			return res.status(404).json({ message: "Class not found" });
		}

		if (tution_class.archived) {
			return res.status(400).json({ message: "Archived classes cannot be updated" });
		}

		const access = await ensureClassAccess(req, tution_class);
		if (!access.allowed) {
			return res.status(403).json({ message: access.message });
		}

		// Check for duplicate paper name in the same class
		const existingPaper = await Paper.findOne({ 
			class_id: id,
			title: title.trim()
		});

		if (existingPaper) {
			return res.status(400).json({ message: "A paper with this name already exists in this class" });
		}

		const fileUrl = `/uploads/papers/${paperFile.filename}`;
		const answerSheetUrl = answerSheetFile
			? `/uploads/answersheets/${answerSheetFile.filename}`
			: undefined;

		const paper = await Paper.create({
			class_id: id,
			title,
			paper_url: fileUrl,
			week: Number.parseInt(week),
			answersheet_url: answerSheetUrl
		});

		res.status(201).json({
			message: "Paper created successfully",
			paper
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

exports.updateAnswerSheet = async (req, res) => {
	try {
		const { paperId } = req.params;
		if (!req.file) {
			return res.status(400).json({ message: "Answer sheet file is required" });
		}

		const paper = await Paper.findById(paperId);
		if (!paper) {
			return res.status(404).json({ message: "Paper not found" });
		}

		const tution_class = await Class.findById(paper.class_id);
		if (!tution_class) {
			return res.status(404).json({ message: "Class not found" });
		}

		if (tution_class.archived) {
			return res.status(400).json({ message: "Archived classes cannot be updated" });
		}

		const access = await ensureClassAccess(req, tution_class);
		if (!access.allowed) {
			return res.status(403).json({ message: access.message });
		}

		paper.answersheet_url = `/uploads/answersheets/${req.file.filename}`;
		await paper.save();

		res.status(200).json({
			message: "Answer sheet updated",
			paper
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

exports.setAnswerSheetVisibility = async (req, res) => {
	try {
		const { paperId } = req.params;
		const { show_answersheet } = req.body;

		if (typeof show_answersheet !== "boolean") {
			return res.status(400).json({ message: "show_answersheet must be boolean" });
		}

		const paper = await Paper.findById(paperId);
		if (!paper) {
			return res.status(404).json({ message: "Paper not found" });
		}

		const tution_class = await Class.findById(paper.class_id);
		if (!tution_class) {
			return res.status(404).json({ message: "Class not found" });
		}

		if (tution_class.archived) {
			return res.status(400).json({ message: "Archived classes cannot be updated" });
		}

		const access = await ensureClassAccess(req, tution_class);
		if (!access.allowed) {
			return res.status(403).json({ message: access.message });
		}

		paper.show_answersheet = show_answersheet;
		await paper.save();

		res.status(200).json({
			message: "Answer sheet visibility updated",
			paper
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

exports.deletePaper = async (req, res) => {
	try {
		const { paperId } = req.params;

		const paper = await Paper.findById(paperId);
		if (!paper) {
			return res.status(404).json({ message: "Paper not found" });
		}

		const tution_class = await Class.findById(paper.class_id);
		if (!tution_class) {
			return res.status(404).json({ message: "Class not found" });
		}

		if (tution_class.archived) {
			return res.status(400).json({ message: "Archived classes cannot be updated" });
		}

		const access = await ensureClassAccess(req, tution_class);
		if (!access.allowed) {
			return res.status(403).json({ message: access.message });
		}

		await Paper.findByIdAndDelete(paperId);
		await PaperStudent.deleteMany({ paper_id: paperId });

		res.status(200).json({
			message: "Paper deleted successfully"
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

exports.updatePaper = async (req, res) => {
	try {
		const { paperId } = req.params;
		const { title, week } = req.body;

		const paperFile = req.files?.paper?.[0];
		const answerSheetFile = req.files?.answersheet?.[0];

		if (!title || !week) {
			return res.status(400).json({ message: "Title and week are required" });
		}

		const paper = await Paper.findById(paperId);
		if (!paper) {
			return res.status(404).json({ message: "Paper not found" });
		}

		const tution_class = await Class.findById(paper.class_id);
		if (!tution_class) {
			return res.status(404).json({ message: "Class not found" });
		}

		if (tution_class.archived) {
			return res.status(400).json({ message: "Archived classes cannot be updated" });
		}

		const access = await ensureClassAccess(req, tution_class);
		if (!access.allowed) {
			return res.status(403).json({ message: access.message });
		}

		// Check for duplicate paper name in the same class (excluding current paper)
		if (title !== paper.title) {
			const existingPaper = await Paper.findOne({ 
				class_id: paper.class_id,
				title: title.trim(),
				_id: { $ne: paperId }
			});

			if (existingPaper) {
				return res.status(400).json({ message: "A paper with this name already exists in this class" });
			}
		}

		paper.title = title;
		paper.week = Number.parseInt(week);

		if (paperFile) {
			paper.paper_url = `/uploads/papers/${paperFile.filename}`;
		}

		if (answerSheetFile) {
			paper.answersheet_url = `/uploads/answersheets/${answerSheetFile.filename}`;
		}

		await paper.save();

		res.status(200).json({
			message: "Paper updated successfully",
			paper
		});
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

exports.getPaperMarks = async (req, res) => {
	try {
		const { paperId } = req.params;

		const loaded = await loadPaperWithAccess(req, paperId);
		if (loaded.error) {
			return res.status(loaded.error.status).json({ message: loaded.error.message });
		}

		const enrollments = await Student_Class.find({ class_id: loaded.paper.class_id });
		const studentIds = enrollments.map((enrollment) => enrollment.user_id);

		if (!studentIds.length) {
			return res.status(200).json({ marks: [] });
		}

		const students = await User.find({
			_id: { $in: studentIds },
			role: "student"
		}).select("_id user_id name email");

		const markRecords = await PaperStudent.find({ paper_id: paperId });
		const marksByStudentId = new Map();
		markRecords.forEach((record) => {
			marksByStudentId.set(record.student_id, record.marks_obtained);
		});

		const marks = students
			.map((student) => ({
				student_id: student._id.toString(),
				index: student.user_id,
				name: student.name,
				email: student.email,
				marks: marksByStudentId.has(student._id.toString())
					? marksByStudentId.get(student._id.toString())
					: null
			}))
			.sort((a, b) => a.index.localeCompare(b.index));

		return res.status(200).json({ marks });
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

exports.upsertPaperMark = async (req, res) => {
	try {
		const { paperId } = req.params;
		const index = (req.body.index || "").trim();
		const rawMarks = req.body.marks;

		if (!index) {
			return res.status(400).json({ message: "Index is required" });
		}

		if (rawMarks === undefined || rawMarks === null || rawMarks === "") {
			return res.status(400).json({ message: "Marks are required" });
		}

		const marks = Number(rawMarks);
		if (!Number.isFinite(marks) || marks < 0) {
			return res.status(400).json({ message: "Marks must be a non-negative number" });
		}

		const loaded = await loadPaperWithAccess(req, paperId);
		if (loaded.error) {
			return res.status(loaded.error.status).json({ message: loaded.error.message });
		}

		if (loaded.tution_class.archived) {
			return res.status(400).json({ message: "Archived classes cannot be updated" });
		}

		const studentsByIndex = await getClassStudentsMap(loaded.paper.class_id);
		const student = studentsByIndex.get(index);

		if (!student) {
			return res.status(404).json({ message: `Student with index '${index}' is not in this class` });
		}

		const record = await PaperStudent.findOneAndUpdate(
			{ paper_id: paperId, student_id: student._id.toString() },
			{ marks_obtained: marks },
			{ upsert: true, new: true, setDefaultsOnInsert: true }
		);

		return res.status(200).json({
			message: "Mark saved successfully",
			mark: {
				paper_id: record.paper_id,
				student_id: record.student_id,
				index,
				marks_obtained: record.marks_obtained
			}
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};

exports.bulkUploadPaperMarks = async (req, res) => {
	try {
		const { paperId } = req.params;

		if (!req.file) {
			return res.status(400).json({ message: "CSV file is required" });
		}

		const loaded = await loadPaperWithAccess(req, paperId);
		if (loaded.error) {
			return res.status(loaded.error.status).json({ message: loaded.error.message });
		}

		if (loaded.tution_class.archived) {
			return res.status(400).json({ message: "Archived classes cannot be updated" });
		}

		const rows = await parseCsvRows(req.file.buffer);
		if (!rows.length) {
			return res.status(400).json({ message: "CSV is empty" });
		}

		const studentsByIndex = await getClassStudentsMap(loaded.paper.class_id);
		const errors = [];
		const operations = [];

		rows.forEach((row, rowIndex) => {
			const normalized = {};
			Object.keys(row).forEach((key) => {
				normalized[String(key).trim().toLowerCase()] = row[key];
			});

			const index = String(normalized.index || "").trim();
			const marksText = String(normalized.marks || "").trim();

			if (!index || !marksText) {
				errors.push(`Row ${rowIndex + 2}: index and marks are required`);
				return;
			}

			const marks = Number(marksText);
			if (!Number.isFinite(marks) || marks < 0) {
				errors.push(`Row ${rowIndex + 2}: marks must be a non-negative number`);
				return;
			}

			const student = studentsByIndex.get(index);
			if (!student) {
				errors.push(`Row ${rowIndex + 2}: student index '${index}' not found in class`);
				return;
			}

			operations.push({
				updateOne: {
					filter: {
						paper_id: paperId,
						student_id: student._id.toString()
					},
					update: {
						$set: {
							marks_obtained: marks
						}
					},
					upsert: true
				}
			});
		});

		if (errors.length) {
			return res.status(400).json({
				message: "Invalid CSV data",
				errors
			});
		}

		if (!operations.length) {
			return res.status(400).json({ message: "No valid rows found in CSV" });
		}

		await PaperStudent.bulkWrite(operations);

		return res.status(200).json({
			message: "Marks uploaded successfully",
			updatedCount: operations.length
		});
	} catch (error) {
		return res.status(500).json({ message: error.message });
	}
};
