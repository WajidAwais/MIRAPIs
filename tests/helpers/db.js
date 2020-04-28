const fs = require("fs");
const path = require("path");
const pool = require("../../config/database");

const TABLES = [
    "course_review", "enroll_course", "lesson", "course", "profile_review",
    "product_review", "sell_record", "rent_record", "picture", "product",
    "instructor", "user", "brand", "category"
];

const seedSql = fs.readFileSync(path.join(__dirname, "../../db/seed.sql"), "utf8")
    .split(";")
    .map(statement => statement.replace(/^\s*--.*$/gm, "").trim())
    .filter(Boolean);

async function resetDb() {
    const db = pool.promise();
    await db.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of TABLES) {
        await db.query(`TRUNCATE TABLE ${table}`);
    }
    await db.query("SET FOREIGN_KEY_CHECKS = 1");
    for (const statement of seedSql) {
        await db.query(statement);
    }
}

const closeDb = () => pool.promise().end();

module.exports = { pool, resetDb, closeDb };
