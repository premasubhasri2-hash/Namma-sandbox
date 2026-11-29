import multer from "multer";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const httpError = (status, message) => Object.assign(new Error(message), { status });

// Files are held in memory just long enough to check them, then saved by
// imageStorage. At most one file per request, in a form field named "photo".
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
});

export function uploadPhoto(req, res, next) {
  upload.single("photo")(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") return next(httpError(413, "Photo is too large (maximum 5 MB)"));
    if (error instanceof multer.MulterError) return next(httpError(400, `Upload problem: ${error.message}`));
    next(error);
  });
}
