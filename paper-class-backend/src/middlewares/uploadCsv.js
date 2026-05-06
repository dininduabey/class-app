const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const mimeType = String(file.mimetype || "").toLowerCase();
    const name = String(file.originalname || "").toLowerCase();
    const isCsvMime = mimeType === "text/csv" || mimeType === "application/vnd.ms-excel";
    const isCsvExtension = name.endsWith(".csv");

    if (isCsvMime || isCsvExtension) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV files allowed"));
    }
  },
});

module.exports = upload;
