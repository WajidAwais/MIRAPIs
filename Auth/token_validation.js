const { verify } = require("jsonwebtoken");

const unauthorized = (res, message) => res.status(401).json({ success: 0, message });

module.exports = {
    checkToken: (req, res, next) => {
        const [scheme, token] = (req.get("authorization") || "").split(" ");
        if(scheme !== "Bearer" || !token){
            return unauthorized(res, "Access denied! unauthorized user");
        }
        verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }, (err, decoded) => {
            if(err || !decoded.result){
                return unauthorized(res, "Invalid Token");
            }
            req.user = decoded.result;
            next();
        });
    }
}
