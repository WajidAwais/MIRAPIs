const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../app");
const { pool, resetDb, closeDb } = require("./helpers/db");
const { signUp, bearer } = require("./helpers/users");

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

let aliceId;
let aliceToken;

beforeAll(resetDb);
afterAll(closeDb);

describe("registration and login", () => {
    it("registers a user and stores a bcrypt hash, not the password", async () => {
        const res = await request(app).post("/Api/User").send(alice);
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(1);
        aliceId = res.body.data.insertId;

        const [rows] = await pool.promise().query("select password from user where user_id=?", [aliceId]);
        expect(rows[0].password).toMatch(/^\$2[aby]\$10\$/);
        expect(rows[0].password).not.toContain(alice.password);
    });

    it("rejects a second account with the same email", async () => {
        const res = await request(app).post("/Api/User").send(alice);
        expect(res.status).toBe(409);
        expect(res.body.success).toBe(0);
    });

    it("rejects a sign-up without a password", async () => {
        const res = await request(app).post("/Api/User").send({ ...alice, email: "nopass@example.test", password: "" });
        expect(res.status).toBe(400);
    });

    it("reports that the email is taken", async () => {
        const res = await request(app).post("/Api/User/Email").send({ email: alice.email });
        expect(res.body.success).toBe(1);
    });

    it("logs in with the right password and returns a token without the hash", async () => {
        const res = await request(app).post("/Api/User/login")
            .send({ email: alice.email, password: alice.password });
        expect(res.body.success).toBe(1);
        expect(res.body.data.password).toBeUndefined();
        const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
        expect(decoded.result.user_id).toBe(aliceId);
        expect(decoded.result.password).toBeUndefined();
        aliceToken = res.body.token;
    });

    it.each([
        ["wrong password", { email: alice.email, password: "wrong" }],
        ["unknown email", { email: "nobody@example.test", password: "x" }],
        ["missing password", { email: alice.email }]
    ])("rejects a login with %s", async (_label, credentials) => {
        const res = await request(app).post("/Api/User/login").send(credentials);
        expect(res.status).toBe(401);
        expect(res.body.token).toBeUndefined();
    });
});

describe("token checks", () => {
    it("returns 401 without a token", async () => {
        const res = await request(app).get("/Api/Brand");
        expect(res.status).toBe(401);
    });

    it("returns 401 for a token signed with another key", async () => {
        const forged = jwt.sign({ result: { user_id: aliceId } }, "not-the-server-key");
        const res = await request(app).get("/Api/Brand").set(bearer(forged));
        expect(res.status).toBe(401);
    });

    it("returns 401 for an unsigned token", async () => {
        const unsigned = jwt.sign({ result: { user_id: aliceId } }, null, { algorithm: "none" });
        const res = await request(app).get("/Api/Brand").set(bearer(unsigned));
        expect(res.status).toBe(401);
    });

    it("lists active brands with a valid token", async () => {
        const res = await request(app).get("/Api/Brand").set(bearer(aliceToken));
        expect(res.status).toBe(200);
        expect(res.body.data.map(b => b.brand_name)).toEqual(["Northwind Optics", "Harbor Audio"]);
    });
});

describe("profile reads", () => {
    it("never returns the password hash for a user profile", async () => {
        const res = await request(app).get(`/Api/User/${aliceId}`);
        expect(res.body.success).toBe(1);
        expect(res.body.data.full_name).toBe(alice.fullname);
        expect(res.body.data).not.toHaveProperty("password");
    });

    it("never returns the password hash for an instructor profile", async () => {
        await request(app).post("/Api/User/AddInstructor").set(bearer(aliceToken))
            .send({ userid: aliceId, expertise: "Photography", experience: "5 years", description: "Demo" });
        const res = await request(app).get(`/Api/User/GetInstructor/${aliceId}`);
        expect(res.body.data.expertise).toBe("Photography");
        expect(res.body.data).not.toHaveProperty("password");

        const login = await request(app).post("/Api/User/instructordata")
            .send({ email: alice.email, password: alice.password });
        expect(login.body.success).toBe(1);
        expect(login.body.data).not.toHaveProperty("password");
    });

    it("reaches GET /cat instead of treating 'cat' as a user id", async () => {
        const res = await request(app).get("/Api/User/cat").set(bearer(aliceToken));
        expect(res.body.success).toBe(1);
        expect(res.body.data).toHaveLength(3);
    });
});

describe("password change", () => {
    it("checks the current password against the hash", async () => {
        const ok = await request(app).post("/Api/User/Password").set(bearer(aliceToken))
            .send({ userid: aliceId, pass: alice.password });
        expect(ok.body.success).toBe(1);
        const bad = await request(app).post("/Api/User/Password").set(bearer(aliceToken))
            .send({ userid: aliceId, pass: "nope" });
        expect(bad.body.success).toBe(0);
    });

    it("stores the new password hashed and lets the user log in with it", async () => {
        const res = await request(app).patch("/Api/User/UpdatePassword").set(bearer(aliceToken))
            .send({ userid: aliceId, pass: "a brand new passphrase" });
        expect(res.body.success).toBe(1);

        const login = await request(app).post("/Api/User/login")
            .send({ email: alice.email, password: "a brand new passphrase" });
        expect(login.body.success).toBe(1);
        const oldLogin = await request(app).post("/Api/User/login")
            .send({ email: alice.email, password: alice.password });
        expect(oldLogin.status).toBe(401);
    });
});

describe("signUp helper", () => {
    it("creates distinct users", async () => {
        const a = await signUp();
        const b = await signUp();
        expect(a.id).not.toBe(b.id);
        expect(a.token).toEqual(expect.any(String));
    });
});
