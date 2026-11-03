const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const authenticateAdmin = require("../middleware/auth");

const router = express.Router();


// ==========================================
// ALLOWED WALLPAPER TYPES
// ==========================================

const allowedMimeTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp"
]);

const allowedExtensions = new Set([
    ".jpg",
    ".jpeg",
    ".png",
    ".webp"
]);


// ==========================================
// FILE NAME
// ==========================================

function createFilename(originalName) {

    const extension =
        path.extname(originalName).toLowerCase();

    return `admin-wallpaper-${Date.now()}${extension}`;
}


// ==========================================
// MULTER STORAGE
// ==========================================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {

        cb(
            null,
            req.app.locals.wallpaperUploadDirectory
        );

    },

    filename: (req, file, cb) => {

        cb(
            null,
            createFilename(file.originalname)
        );

    }

});


// ==========================================
// MULTER UPLOAD
// ==========================================

const upload = multer({

    storage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {

        const extension =
            path.extname(
                file.originalname
            ).toLowerCase();


        if (
            allowedMimeTypes.has(file.mimetype) &&
            allowedExtensions.has(extension)
        ) {

            cb(null, true);

        } else {

            cb(
                new Error(
                    "Only JPG, PNG and WEBP images are allowed."
                )
            );

        }

    }

});


// ==========================================
// GET CURRENT WALLPAPER
// ==========================================

router.get(
    "/wallpaper",
    (req, res) => {

        try {

            const db =
                req.app.locals.db;


            const setting =
                db.prepare(`
                    SELECT value
                    FROM settings
                    WHERE key = 'admin_wallpaper'
                `).get();


            if (
                !setting ||
                !setting.value
            ) {

                return res.json({

                    success: true,

                    url: null

                });

            }


            res.json({

                success: true,

                url:
                    `/uploads/wallpaper/${encodeURIComponent(
                        setting.value
                    )}`

            });

        }

        catch (error) {

            console.error(
                "Get wallpaper error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Failed to load wallpaper"

            });

        }

    }
);


// ==========================================
// UPLOAD / CHANGE WALLPAPER
// ADMIN ONLY
// ==========================================

router.post(
    "/wallpaper",

    authenticateAdmin,

    upload.single("wallpaper"),

    (req, res) => {

        try {

            if (!req.file) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Please select a wallpaper image."

                });

            }


            const db =
                req.app.locals.db;


            const directory =
                req.app.locals
                    .wallpaperUploadDirectory;


            // Get previous wallpaper

            const oldSetting =
                db.prepare(`
                    SELECT value
                    FROM settings
                    WHERE key = 'admin_wallpaper'
                `).get();


            // Save new wallpaper

            db.prepare(`
                INSERT INTO settings
                    (key, value)

                VALUES
                    ('admin_wallpaper', ?)

                ON CONFLICT(key)
                DO UPDATE SET
                    value = excluded.value
            `).run(
                req.file.filename
            );


            // Delete old wallpaper

            if (
                oldSetting &&
                oldSetting.value
            ) {

                const oldPath =
                    path.join(
                        directory,
                        oldSetting.value
                    );


                if (
                    oldSetting.value !==
                        req.file.filename &&
                    fs.existsSync(oldPath)
                ) {

                    fs.unlinkSync(oldPath);

                }

            }


            res.json({

                success: true,

                message:
                    "Wallpaper updated successfully",

                url:
                    `/uploads/wallpaper/${encodeURIComponent(
                        req.file.filename
                    )}`

            });

        }

        catch (error) {

            console.error(
                "Upload wallpaper error:",
                error
            );


            // Remove uploaded file
            // if database update failed

            if (
                req.file &&
                req.file.path &&
                fs.existsSync(
                    req.file.path
                )
            ) {

                try {

                    fs.unlinkSync(
                        req.file.path
                    );

                }

                catch (_) {}

            }


            res.status(500).json({

                success: false,

                message:
                    "Failed to update wallpaper"

            });

        }

    }
);


// ==========================================
// MULTER ERROR HANDLER
// ==========================================

router.use(
    (error, req, res, next) => {

        if (
            error instanceof multer.MulterError
        ) {

            if (
                error.code ===
                "LIMIT_FILE_SIZE"
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Wallpaper must be 10 MB or smaller."

                });

            }


            return res.status(400).json({

                success: false,

                message:
                    error.message

            });

        }


        if (error) {

            return res.status(400).json({

                success: false,

                message:
                    error.message ||
                    "Wallpaper upload failed"

            });

        }


        next();

    }
);


module.exports = router;