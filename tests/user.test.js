const request = require("supertest");
const app = require("../app");
const { resetDb, closeDb } = require("./helpers/db");

const alice = {
    fullname: "Alice Example",
    usertype: "student",
    email: "alice@example.test",
    password: "correct horse battery",
    phone: "000-0000",
    address: "1 Example Street",
    gender: "female",
    avatar: null
};

beforeAll(resetDb);
afterAll(closeDb);

describe("user registration and login", () => {
    it("registers a user", async () => {
        const res = await request(app).post("/Api/User").send(alice);
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(1);
        expect(res.body.data.insertId).toEqual(expect.any(Number));
    });

    it("reports that the email is taken", async () => {
        const res = await request(app).post("/Api/User/Email").send({ email: alice.email });
        expect(res.body.success).toBe(1);
    });

    it("logs in with the right password and returns a token", async () => {
        const res = await request(app).post("/Api/User/login")
            .send({ email: alice.email, password: alice.password });
        expect(res.body.success).toBe(1);
        expect(res.body.token).toEqual(expect.any(String));
        expect(res.body.data.password).toBeUndefined();
    });

    it("rejects a wrong password", async () => {
        const res = await request(app).post("/Api/User/login")
            .send({ email: alice.email, password: "wrong" });
        expect(res.body.success).toBe(0);
        expect(res.body.token).toBeUndefined();
    });

    it("rejects protected routes without a token", async () => {
        const res = await request(app).get("/Api/Brand");
        expect(res.body.success).toBe(0);
    });
});
