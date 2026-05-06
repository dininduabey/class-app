const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");

const chatDir = path.join(__dirname, "..", "uploads", "chat");

if (!fs.existsSync(chatDir)) {
  fs.mkdirSync(chatDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, chatDir),
  filename: (_, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    const safeName = nameWithoutExt.replaceAll(/[^a-zA-Z0-9-_.]/g, "_");
    cb(null, `${timestamp}-${safeName}${ext}`);
  }
});

const fileFilter = (_, file, cb) => {
  if (file.mimetype?.startsWith("image/")) {
    return cb(null, true);
  }
  return cb(new Error("Only image files are allowed"));
};

const uploadChatImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

module.exports = uploadChatImage;