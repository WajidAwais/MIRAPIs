const router = require("express").Router();
const { checkToken } = require("../../Auth/token_validation");

const stripeClient = () => process.env.STRIPE_SECRET_KEY
    ? require("stripe")(process.env.STRIPE_SECRET_KEY)
    : null;

const badRequest = (res, message) => res.status(400).json({ success: 0, message });

// Charges a Stripe card token. `amount` is in the smallest PKR unit (paisa).
router.post("/payment", checkToken, async (req, res) => {
    const { instrument, token } = req.body;
    const amount = Number(req.body.amount);
    if(!Number.isInteger(amount) || amount <= 0) {
        return badRequest(res, "amount must be a positive whole number of paisa");
    }
    if(!token || typeof token.id !== "string" || !instrument || typeof instrument.title !== "string") {
        return badRequest(res, "token.id and instrument.title are required");
    }
    const stripe = stripeClient();
    if(!stripe) {
        return res.status(503).json({ success: 0, message: "Payments are not configured on this server" });
    }
    try {
        const customer = await stripe.customers.create({
            email: token.email,
            source: token.id,
            name: token.card && token.card.name
        });
        await stripe.charges.create({
            amount,
            description: `purchase of Instrument ${instrument.title}`,
            currency: "PKR",
            customer: customer.id
        });
        return res.send("Success");
    } catch (err) {
        console.error(err.message);
        return res.status(402).json({ success: 0, message: err.message });
    }
});

module.exports = router;
