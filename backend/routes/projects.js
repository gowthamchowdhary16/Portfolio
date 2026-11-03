const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");

const router = express.Router();


// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

function authenticateAdmin(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    const token =
        authHeader.startsWith("Bearer ")
            ? authHeader.substring(7)
            : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Invalid authorization"
        });
    }

    try {

        const decoded =
            jwt.verify(
                token,
                process.env.JWT_SECRET
            );

        if (decoded.role !== "admin") {

            return res.status(403).json({
                success: false,
                message: "Admin access required"
            });

        }

        req.admin = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });

    }

}


// ==========================================
// MULTER STORAGE
// ==========================================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {

        cb(
            null,
            req.app.locals.projectUploadDirectory
        );

    },

    filename: (req, file, cb) => {

        const extension =
            path.extname(file.originalname);

        const filename =
            `${Date.now()}-${Math.random()
                .toString(36)
                .substring(2, 10)}${extension}`;

        cb(null, filename);

    }

});


const upload = multer({

    storage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {

        const allowed =
            [
                ".jpg",
                ".jpeg",
                ".png",
                ".webp"
            ];

        const extension =
            path.extname(
                file.originalname
            ).toLowerCase();

        if (!allowed.includes(extension)) {

            return cb(
                new Error(
                    "Only JPG, JPEG, PNG and WEBP images are allowed."
                )
            );

        }

        cb(null, true);

    }

});


// ==========================================
// GET ALL PROJECTS
// PUBLIC
// ==========================================

router.get("/", (req, res) => {

    try {

        const db =
            req.app.locals.db;

        const projects =
            db.prepare(`
                SELECT *
                FROM projects
                ORDER BY featured DESC, id DESC
            `).all();


        const formatted =
            projects.map(project => ({

                id: project.id,

                title: project.title,

                description:
                    project.description || "",

                technologies:
                    project.technologies || "",

                category:
                    project.category || "",

                github_url:
                    project.github_url || "",

                live_url:
                    project.live_url || "",

                featured:
                    Boolean(project.featured),

                image_url:
                    project.filename
                        ? `/uploads/projects/${project.filename}`
                        : "",

                created_at:
                    project.created_at

            }));


        res.json({

            success: true,

            projects: formatted

        });

    } catch (error) {

        console.error(error);

        res.status(500).json({

            success: false,

            message: "Failed to load projects"

        });

    }

});


// ==========================================
// ADD PROJECT
// ADMIN ONLY
// ==========================================

router.post(
    "/",
    authenticateAdmin,
    upload.single("image"),
    (req, res) => {

        try {

            const {
                title,
                description,
                technologies,
                category,
                github_url,
                live_url,
                featured
            } = req.body;


            if (!title) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Project title is required"

                });

            }


            const db =
                req.app.locals.db;


            const filename =
                req.file
                    ? req.file.filename
                    : null;


            const originalName =
                req.file
                    ? req.file.originalname
                    : null;


            const result =
                db.prepare(`
                    INSERT INTO projects (
                        title,
                        description,
                        technologies,
                        category,
                        github_url,
                        live_url,
                        filename,
                        original_name,
                        featured
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `).run(

                    title,

                    description || "",

                    technologies || "",

                    category || "",

                    github_url || "",

                    live_url || "",

                    filename,

                    originalName,

                    featured === "true"
                        || featured === "1"
                        ? 1
                        : 0

                );


            const project =
                db.prepare(`
                    SELECT *
                    FROM projects
                    WHERE id = ?
                `).get(result.lastInsertRowid);


            res.status(201).json({

                success: true,

                message:
                    "Project added successfully",

                project: {

                    id: project.id,

                    title: project.title,

                    description:
                        project.description,

                    technologies:
                        project.technologies,

                    category:
                        project.category,

                    github_url:
                        project.github_url,

                    live_url:
                        project.live_url,

                    featured:
                        Boolean(project.featured),

                    image_url:
                        project.filename
                            ? `/uploads/projects/${project.filename}`
                            : ""

                }

            });

        } catch (error) {

            console.error(error);

            if (req.file) {

                const filePath =
                    path.join(
                        req.app.locals.projectUploadDirectory,
                        req.file.filename
                    );

                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }

            }


            res.status(500).json({

                success: false,

                message:
                    "Failed to add project"

            });

        }

    }
);


// ==========================================
// DELETE PROJECT
// ADMIN ONLY
// ==========================================

router.delete(
    "/:id",
    authenticateAdmin,
    (req, res) => {

        try {

            const db =
                req.app.locals.db;

            const id =
                Number(req.params.id);


            const project =
                db.prepare(`
                    SELECT *
                    FROM projects
                    WHERE id = ?
                `).get(id);


            if (!project) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Project not found"

                });

            }


            db.prepare(`
                DELETE FROM projects
                WHERE id = ?
            `).run(id);


            if (project.filename) {

                const filePath =
                    path.join(
                        req.app.locals.projectUploadDirectory,
                        project.filename
                    );

                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }

            }


            res.json({

                success: true,

                message:
                    "Project deleted successfully"

            });

        } catch (error) {

            console.error(error);

            res.status(500).json({

                success: false,

                message:
                    "Failed to delete project"

            });

        }

    }
);


module.exports = router;