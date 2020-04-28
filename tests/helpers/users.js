const request = require("supertest");
const app = require("../../app");

let counter = 0;

// Registers a fictional user and logs in; returns { id, token, email, password }.
async function signUp(overrides = {}) {
    counter += 1;
    const user = {
        fullname: `Test User ${counter}`,
        usertype: "student",
        email: `user${counter}.${Date.now()}@example.test`,
        password: `pass-${counter}-word`,
        phone: "000-0000",
        address: "1 Example Street",
        gender: "other",
        avatar: null,
        ...overrides
    };
    const created = await request(app).post("/Api/User").send(user);
    if(created.body.success !== 1) {
        throw new Error(`sign-up failed: ${JSON.stringify(created.body)}`);
    }
    const login = await request(app).post("/Api/User/login")
        .send({ email: user.email, password: user.password });
    return { id: created.body.data.insertId, token: login.body.token, email: user.email, password: user.password };
}

const bearer = token => ({ Authorization: `Bearer ${token}` });

module.exports = { signUp, bearer };
