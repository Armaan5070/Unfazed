import multer from "multer";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1
    },
    fileFilter: (_req, file, callback) => {
        const supportedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!supportedTypes.includes(file.mimetype)) {
            callback(new Error("Choose a JPEG, PNG, or WebP image."));
            return;
        }

        callback(null, true);
    }
});

export const receiveProfilePhoto = (req, res, next) => {
    upload.single("photo")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Profile photos must be 2 MB or smaller."
            : error.message || "Could not read the profile photo.";
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

        return res.status(status).json({ message });
    });
};
