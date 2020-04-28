const express = require("express");
const cors = require("cors");

const userRouter = require("./Api/User/user.router");
const catRouter = require("./Api/Category/cat.router");
const brandRouter = require("./Api/Brand/brand.router");
const prodRouter = require("./Api/Product/prod.router");
const courseRouter = require("./Api/Course/course.router");
const uploadRouter = require("./Api/Upload/upload.router");
const paymentRouter = require("./Api/Payment/payment.router");

const app = express();

app.use(express.json());
app.use(cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "PUT", "POST", "DELETE", "PATCH"]
}));

app.use("/Api/User", userRouter);
app.use("/Api/Category", catRouter);
app.use("/Api/Brand", brandRouter);
app.use("/Api/Product", prodRouter);
app.use("/Api/Course", courseRouter);

app.use(uploadRouter);
app.use(paymentRouter);

// Last-resort handler so failures surface as the API's JSON shape instead of an HTML stack trace.
app.use((err, req, res, next) => {
    console.error(err);
    if(res.headersSent) {
        return next(err);
    }
    return res.status(500).json({ success: 0, message: "Internal Server Error" });
});

module.exports = app;
