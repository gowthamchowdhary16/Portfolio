const jwt = require("jsonwebtoken");

function authenticateAdmin(req, res, next) {

    try {

        const authorization =
            req.headers.authorization;

        if (!authorization) {

            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });

        }

        const token =
            authorization.replace("Bearer ", "");

        const decoded = jwt.verify(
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

module.exports = authenticateAdmin;