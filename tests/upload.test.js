const fs = require("fs");
const path = require("path");
const request = require("supertest");
const { Jimp } = require("jimp");
const app = require("../app");
const { resetDb, closeDb } = require("./helpers/db");
const { signUp, bearer } = require("./helpers/users");

// A valid 1x1 PNG, generated for the tests.
const tinyPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64"
);
const fakeMp4 = Buffer.concat([
    Buffer.from([0x00, 0x00, 0x00, 0x18]), Buffer.from("ftypisom"), Buffer.alloc(64)
]);
const pngSize = buffer => ({ width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) });
const storedFiles = dir => fs.readdirSync(path.join(process.env.UPLOAD_DIR, dir));

let user;

beforeAll(async () => {
    await resetDb();
    user = await signUp();
});
afterAll(async () => {
    await closeDb();
    fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
});

describe("image uploads", () => {
    it("stores a product image resized into a 300x300 box and serves it", async () => {
        const res = await request(app).post("/upload").set(bearer(user.token))
            .attach("product", tinyPng, { filename: "camera.png", contentType: "image/png" });
        expect(res.status).toBe(200);
        expect(res.body.file_name).toMatch(/^product_\d+_[0-9a-f]{8}\.png$/);
        expect(res.body.product_url).toMatch(new RegExp(`/product/${res.body.file_name}$`));

        const served = await request(app).get(`/product/${res.body.file_name}`).buffer(true);
        expect(served.status).toBe(200);
        expect(served.headers["x-content-type-options"]).toBe("nosniff");
        expect(pngSize(served.body)).toEqual({ width: 300, height: 300 });
    });

    it("stores a JPEG and keeps it a JPEG", async () => {
        const jpeg = await new Jimp({ width: 640, height: 320, color: 0x336699ff }).getBuffer("image/jpeg");
        const res = await request(app).post("/upload").set(bearer(user.token))
            .attach("product", jpeg, { filename: "wide.jpeg", contentType: "image/jpeg" });
        expect(res.status).toBe(200);
        expect(res.body.file_name).toMatch(/\.jpg$/);
        const stored = await Jimp.read(path.join(process.env.UPLOAD_DIR, "images", res.body.file_name));
        expect([stored.width, stored.height]).toEqual([300, 300]);
    });

    it("accepts an avatar without a token so sign-up can upload it first", async () => {
        const res = await request(app).post("/avatarUpload")
            .attach("avatar", tinyPng, { filename: "me.png", contentType: "image/png" });
        expect(res.status).toBe(200);
        expect(storedFiles("Avatars")).toContain(res.body.file_name);
    });

    it("requires a token for product, course picture and video uploads", async () => {
        for(const [url, field] of [["/upload", "product"], ["/coursepicUpload", "coursepic"], ["/videoUpload", "video"]]) {
            const res = await request(app).post(url).attach(field, tinyPng, { filename: "x.png", contentType: "image/png" });
            expect(res.status).toBe(401);
        }
    });

    it("ignores the client's file name, so a traversal name cannot escape the folder", async () => {
        const res = await request(app).post("/coursepicUpload").set(bearer(user.token))
            .attach("coursepic", tinyPng, { filename: "../../server.png", contentType: "image/png" });
        expect(res.status).toBe(200);
        expect(res.body.file_name).toMatch(/^coursepic_\d+_[0-9a-f]{8}\.png$/);
        expect(storedFiles("CoursePics")).toContain(res.body.file_name);
    });

    it("rejects a non-image type with 415 and stores nothing", async () => {
        const before = storedFiles("images").length;
        const res = await request(app).post("/upload").set(bearer(user.token))
            .attach("product", Buffer.from("<script>alert(1)</script>"), { filename: "x.html", contentType: "text/html" });
        expect(res.status).toBe(415);
        expect(storedFiles("images")).toHaveLength(before);
    });

    it("rejects a file that claims to be a PNG but is not, and deletes it", async () => {
        const before = storedFiles("images").length;
        const res = await request(app).post("/upload").set(bearer(user.token))
            .attach("product", Buffer.from("definitely not an image"), { filename: "x.png", contentType: "image/png" });
        expect(res.status).toBe(415);
        expect(storedFiles("images")).toHaveLength(before);
    });

    it("rejects an avatar over 2 MB with 413", async () => {
        const big = Buffer.concat([tinyPng, Buffer.alloc(2 * 1024 * 1024)]);
        const res = await request(app).post("/avatarUpload")
            .attach("avatar", big, { filename: "big.png", contentType: "image/png" });
        expect(res.status).toBe(413);
    });

    it("asks for the right form field when the file is missing", async () => {
        const res = await request(app).post("/upload").set(bearer(user.token)).field("note", "no file");
        expect(res.status).toBe(400);
    });
});

describe("video uploads", () => {
    it("stores an mp4 whose header matches", async () => {
        const res = await request(app).post("/videoUpload").set(bearer(user.token))
            .attach("video", fakeMp4, { filename: "lesson.mp4", contentType: "video/mp4" });
        expect(res.status).toBe(200);
        expect(res.body.video_url).toMatch(/\/video\/video_\d+_[0-9a-f]{8}\.mp4$/);
    });

    it("rejects a file labelled video/mp4 that is not one", async () => {
        const res = await request(app).post("/videoUpload").set(bearer(user.token))
            .attach("video", Buffer.alloc(64, 1), { filename: "lesson.mp4", contentType: "video/mp4" });
        expect(res.status).toBe(415);
    });
});
