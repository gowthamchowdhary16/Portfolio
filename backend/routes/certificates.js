const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const { authenticateAdmin } = require("../middleware/auth");

const router = express.Router();

/* =========================================
   FILE STORAGE
========================================= */

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        const uploadDirectory = req.app.locals.uploadDirectory;

        if (!uploadDirectory) {
            return callback(
                new Error("Certificate upload directory is not configured.")
            );
        }

        fs.mkdirSync(uploadDirectory, {
            recursive: true
        });

        callback(null, uploadDirectory);
    },

    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const uniqueName =
            `certificate-${Date.now()}-${Math.round(Math.random() * 1e9)}` +
            extension;

        callback(null, uniqueName);
    }
});

/* =========================================
   FILE VALIDATION
========================================= */

const upload = multer({
    storage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (
            file.mimetype !== "application/pdf" ||
            extension !== ".pdf"
        ) {
            return callback(
                new Error("Only PDF certificate files are allowed.")
            );
        }

        callback(null, true);
    }
});

/* =========================================
   PUBLIC: GET CERTIFICATES
   GET /api/certificates
========================================= */

router.get("/", (req, res) => {
    try {
        const db = req.app.locals.db;

        const certificates = db.prepare(`
            SELECT
                id,
                title,
                issuer,
                category,
                date,
                filename,
                original_name,
                created_at
            FROM certificates
            ORDER BY created_at DESC
        `).all();

        const result = certificates.map((certificate) => ({
            ...certificate,

            url: `/uploads/certificates/${encodeURIComponent(
                certificate.filename
            )}`
        }));

        res.json({
            success: true,
            certificates: result
        });

    } catch (error) {
        console.error("Get certificates error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load certificates."
        });
    }
});

/* =========================================
   ADMIN: UPLOAD CERTIFICATE
   POST /api/certificates
========================================= */

router.post(
    "/",
    authenticateAdmin,
    (req, res, next) => {
        upload.single("certificate")(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message || "Certificate upload failed."
                });
            }

            next();
        });
    },
    (req, res) => {
        let uploadedFilePath = null;

        try {
            const db = req.app.locals.db;

            const title =
                typeof req.body.title === "string"
                    ? req.body.title.trim()
                    : "";

            const issuer =
                typeof req.body.issuer === "string"
                    ? req.body.issuer.trim()
                    : "";

            const category =
                typeof req.body.category === "string"
                    ? req.body.category.trim()
                    : "";

            const date =
                typeof req.body.date === "string"
                    ? req.body.date.trim()
                    : "";

            if (!title) {
                return res.status(400).json({
                    success: false,
                    message: "Certificate title is required."
                });
            }

            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a certificate category."
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a PDF certificate."
                });
            }

            uploadedFilePath = path.join(
                req.app.locals.uploadDirectory,
                req.file.filename
            );

            /*
             * Insert the category into SQLite.
             * The category column must exist in the database.
             */

            const insertCertificate = db.prepare(`
                INSERT INTO certificates (
                    title,
                    issuer,
                    category,
                    date,
                    filename,
                    original_name
                )
                VALUES (?, ?, ?, ?, ?, ?)
            `);

            const result = insertCertificate.run(
                title,
                issuer,
                category,
                date,
                req.file.filename,
                req.file.originalname
            );

            const savedCertificate = db.prepare(`
                SELECT
                    id,
                    title,
                    issuer,
                    category,
                    date,
                    filename,
                    original_name,
                    created_at
                FROM certificates
                WHERE id = ?
            `).get(result.lastInsertRowid);

            console.log(
                "Certificate saved:",
                savedCertificate
            );

            return res.status(201).json({
                success: true,
                message: "Certificate uploaded successfully.",
                certificate: {
                    ...savedCertificate,

                    url: `/uploads/certificates/${encodeURIComponent(
                        savedCertificate.filename
                    )}`
                }
            });

        } catch (error) {
            console.error("Upload certificate error:", error);

            /*
             * Remove the uploaded file if the database insert failed.
             */

            if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
                try {
                    fs.unlinkSync(uploadedFilePath);
                } catch (fileError) {
                    console.error(
                        "Failed to remove uploaded file:",
                        fileError
                    );
                }
            }

            return res.status(500).json({
                success: false,
                message: "Failed to save certificate.",
                error: error.message
            });
        }
    }
);

/* =========================================
   ADMIN: DELETE CERTIFICATE
   DELETE /api/certificates/:id
========================================= */

router.delete("/:id", authenticateAdmin, (req, res) => {
    try {
        const db = req.app.locals.db;

        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid certificate ID."
            });
        }

        const certificate = db.prepare(`
            SELECT id, filename
            FROM certificates
            WHERE id = ?
        `).get(id);

        if (!certificate) {
            return res.status(404).json({
                success: false,
                message: "Certificate not found."
            });
        }

        db.prepare(`
            DELETE FROM certificates
            WHERE id = ?
        `).run(id);

        const filePath = path.join(
            req.app.locals.uploadDirectory,
            certificate.filename
        );

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        return res.json({
            success: true,
            message: "Certificate deleted successfully."
        });

    } catch (error) {
        console.error("Delete certificate error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete certificate."
        });
    }
});

module.exports = router;