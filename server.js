require("dotenv").config({ quiet: true });
const app = require("./app");

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set; refusing to start without a token signing key.");
    process.exit(1);
}

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Listening on port ${port}`));
