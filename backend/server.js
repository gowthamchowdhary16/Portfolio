const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");
const Database = require("better-sqlite3");

dotenv.config();

const authRoutes = require("./routes/auth");

const certificateRoutes = require("./routes/certificates");
const projectRoutes = require("./routes/projects");
const settingsRoutes = require("./routes/settings");

const app = express();

const PORT = process.env.PORT || 5000;

/* ==========================================
   DIRECTORIES
========================================== */

const uploadDirectory = path.join(
    __dirname,
    "uploads",
    "certificates"
);

const projectUploadDirectory = path.join(
    __dirname,
    "uploads",
    "projects"
);

const wallpaperUploadDirectory = path.join(
    __dirname,
    "uploads",
    "wallpaper"
);

/*
 * Create upload directories automatically.
 */

[
    uploadDirectory,
    projectUploadDirectory,
    wallpaperUploadDirectory
].forEach((directory) => {
    fs.mkdirSync(directory, {
        recursive: true
    });
});

/* ==========================================
   DATABASE CONNECTION
========================================== */

const db = new Database(
    path.join(__dirname, "portfolio.db")
);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

/* ==========================================
   CERTIFICATES TABLE
========================================== */

db.exec(`
    CREATE TABLE IF NOT EXISTS certificates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        issuer TEXT DEFAULT '',
        category TEXT DEFAULT '',
        date TEXT DEFAULT '',
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

/*
 * DATABASE MIGRATION
 *
 * If the certificates table already existed without
 * the category column, add that column automatically.
 */

const certificateColumns = db
    .prepare("PRAGMA table_info(certificates)")
    .all();

const hasCategoryColumn = certificateColumns.some(
    (column) => column.name === "category"
);

if (!hasCategoryColumn) {
    db.exec(`
        ALTER TABLE certificates
        ADD COLUMN category TEXT DEFAULT ''
    `);

    console.log(
        "Database migration: category column added."
    );
}

/*
 * Ensure category is never NULL for existing records.
 */

db.exec(`
    UPDATE certificates
    SET category = ''
    WHERE category IS NULL
`);

/* ==========================================
   PROJECTS TABLE
========================================== */

db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        technologies TEXT,
        category TEXT,
        github_url TEXT,
        live_url TEXT,
        filename TEXT,
        original_name TEXT,
        featured INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

/* ==========================================
   SETTINGS TABLE
========================================== */

db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
    )
`);

/* ==========================================
   SHARE DATABASE AND DIRECTORIES WITH ROUTES
========================================== */

app.locals.db = db;

app.locals.uploadDirectory = uploadDirectory;

app.locals.projectUploadDirectory =
    projectUploadDirectory;

app.locals.wallpaperUploadDirectory =
    wallpaperUploadDirectory;

/* ==========================================
   MIDDLEWARE
========================================== */

app.use(
    cors({
        origin: true,
        credentials: true
    })
);

app.use(express.json());

app.use(
    express.urlencoded({
        extended: true
    })
);

/* ==========================================
   STATIC FILES
========================================== */

/*
 * Certificate PDF files.
 */

app.use(
    "/uploads/certificates",
    express.static(uploadDirectory)
);

/*
 * Project image files.
 */

app.use(
    "/uploads/projects",
    express.static(projectUploadDirectory)
);

/*
 * Admin wallpaper files.
 */

app.use(
    "/uploads/wallpaper",
    express.static(wallpaperUploadDirectory)
);

/*
 * Admin dashboard.
 */

app.use(
    "/admin",
    express.static(
        path.join(__dirname, "admin")
    )
);

/* ==========================================
   API ROUTES
========================================== */

/*
 * Authentication routes.
 */

app.use(
    "/api/auth",
    authRoutes
);

/*
 * Certificate routes.
 *
 * GET    /api/certificates
 * POST   /api/certificates
 * DELETE /api/certificates/:id
 */

app.use(
    "/api/certificates",
    certificateRoutes
);

/*
 * Project routes.
 */

app.use(
    "/api/projects",
    projectRoutes
);

/*
 * Settings and wallpaper routes.
 */

app.use(
    "/api/settings",
    settingsRoutes
);

/* ==========================================
   HEALTH CHECK
========================================== */

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Portfolio backend is running"
    });
});

/* ==========================================
   404 HANDLER FOR UNKNOWN API ROUTES
========================================== */

app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
});

/* ==========================================
   ERROR HANDLER
========================================== */

app.use((error, req, res, next) => {
    console.error("Server error:", error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(error.status || 500).json({
        success: false,
        message: error.message || "Internal server error."
    });
});

/* ==========================================
   START SERVER
========================================== */

const server = app.listen(PORT, () => {
    console.log(`
========================================
       GOWTHAM PORTFOLIO BACKEND
========================================

 Server:
 http://localhost:${PORT}

 Admin:
 http://localhost:${PORT}/admin

 API:
 http://localhost:${PORT}/api

 Health:
 http://localhost:${PORT}/api/health

 Certificate API:
 http://localhost:${PORT}/api/certificates

 Project API:
 http://localhost:${PORT}/api/projects

 Settings API:
 http://localhost:${PORT}/api/settings

========================================
`);
});

/* ==========================================
   GRACEFUL SHUTDOWN
========================================== */

function shutdown() {
    console.log("\nShutting down portfolio backend...");

    server.close(() => {
        try {
            db.close();

            console.log("Database connection closed.");

            process.exit(0);
        } catch (error) {
            console.error(
                "Error closing database:",
                error
            );

            process.exit(1);
        }
    });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);