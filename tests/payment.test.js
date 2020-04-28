const request = require("supertest");
const app = require("../app");
const { resetDb, closeDb } = require("./helpers/db");
const { signUp, bearer } = require("./helpers/users");

const mockStripeApi = {
    customers: { create: jest.fn() },
    charges: { create: jest.fn() }
};
jest.mock("stripe", () => jest.fn(() => mockStripeApi));

const payment = {
    amount: 250000,
    instrument: { title: "Demo acoustic guitar" },
    token: { id: "tok_visa", email: "buyer@example.test", card: { name: "Demo Buyer" } }
};

let user;

beforeAll(async () => {
    await resetDb();
    user = await signUp();
});
afterAll(closeDb);
afterEach(() => {
    delete process.env.STRIPE_SECRET_KEY;
    jest.clearAllMocks();
});

describe("POST /payment", () => {
    it("requires a token", async () => {
        const res = await request(app).post("/payment").send(payment);
        expect(res.status).toBe(401);
    });

    it("answers 503 when no Stripe key is configured", async () => {
        const res = await request(app).post("/payment").set(bearer(user.token)).send(payment);
        expect(res.status).toBe(503);
    });

    it.each([
        ["a negative amount", { amount: -5 }],
        ["a fractional amount", { amount: 10.5 }],
        ["a missing card token", { token: {} }]
    ])("rejects %s", async (_label, change) => {
        process.env.STRIPE_SECRET_KEY = "sk_test_placeholder";
        const res = await request(app).post("/payment").set(bearer(user.token)).send({ ...payment, ...change });
        expect(res.status).toBe(400);
        expect(mockStripeApi.charges.create).not.toHaveBeenCalled();
    });

    it("creates a customer and charges it", async () => {
        process.env.STRIPE_SECRET_KEY = "sk_test_placeholder";
        mockStripeApi.customers.create.mockResolvedValue({ id: "cus_demo" });
        mockStripeApi.charges.create.mockResolvedValue({ id: "ch_demo" });

        const res = await request(app).post("/payment").set(bearer(user.token)).send(payment);
        expect(res.status).toBe(200);
        expect(res.text).toBe("Success");
        expect(mockStripeApi.customers.create).toHaveBeenCalledWith(
            expect.objectContaining({ email: "buyer@example.test", source: "tok_visa", name: "Demo Buyer" })
        );
        expect(mockStripeApi.charges.create).toHaveBeenCalledWith(
            expect.objectContaining({ amount: 250000, currency: "PKR", customer: "cus_demo" })
        );
    });

    it("reports a declined card as 402 with only the message", async () => {
        process.env.STRIPE_SECRET_KEY = "sk_test_placeholder";
        mockStripeApi.customers.create.mockRejectedValue(Object.assign(new Error("Your card was declined."), { raw: { secret: "x" } }));

        const res = await request(app).post("/payment").set(bearer(user.token)).send(payment);
        expect(res.status).toBe(402);
        expect(res.body).toEqual({ success: 0, message: "Your card was declined." });
    });

    it("no longer exposes the broken /withdraw handler", async () => {
        const res = await request(app).post("/withdraw").set(bearer(user.token)).send({});
        expect(res.status).toBe(404);
    });
});
