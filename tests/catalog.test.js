const request = require("supertest");
const app = require("../app");
const { resetDb, closeDb } = require("./helpers/db");

beforeAll(resetDb);
afterAll(closeDb);

describe("GET /Api/Category", () => {
    it("lists only active categories", async () => {
        const res = await request(app).get("/Api/Category");
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(1);
        expect(res.body.data.map(c => c.cat_name)).toEqual(["Cameras", "Music Gear", "Camping"]);
    });
});
