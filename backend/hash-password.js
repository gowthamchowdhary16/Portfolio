const bcrypt = require("bcryptjs");

const password = "YOUR_ADMIN_PASSWORD";

bcrypt.hash(password, 12)
    .then(hash => {
        console.log("\nYour password hash:\n");
        console.log(hash);
        console.log("");
    });