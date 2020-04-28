const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-signing-key";
process.env.DB_HOST = process.env.DB_HOST || "127.0.0.1";
process.env.DB_PORT = process.env.DB_PORT || "3306";
process.env.DB_USER = process.env.DB_USER || "mirapi";
process.env.DB_PASS = process.env.DB_PASS || "mirapi";
process.env.MYSQL_DB = process.env.MYSQL_DB || "mirapi_test";
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "mirapi-uploads-"));
delete process.env.STRIPE_SECRET_KEY;
