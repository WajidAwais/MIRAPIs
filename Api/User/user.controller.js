const { create, getUserById, updateUser, getUserByEmail, getInstructorByEmail, getCategories, getUsers, getUserEmail, profileReview, addInstructor, updateUserType, getInstructorById, getUserReviewsById, getUserRatingById, getUserPassword, updatePassword} = require("./user.service");

const { sign } = require("jsonwebtoken");
const { hash, compare } = require("bcryptjs");

const BCRYPT_ROUNDS = 10;

const withoutPassword = ({ password, ...user }) => user;

const missingPassword = res => res.status(400).json({
    success: 0,
    message: "Password is required"
});

module.exports = {
    createUser: async (req, res) => {
        const body = req.body;
        if(typeof body.password !== "string" || body.password === "") {
            return missingPassword(res);
        }
        const password = await hash(body.password, BCRYPT_ROUNDS);
        create({ ...body, password }, (err, results) => {
            if(err && err.code === "ER_DUP_ENTRY"){
                return res.status(409).json({
                    success: 0,
                    message: "Email is already registered"
                });
            }
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            })
        });
    },
    getEmail: (req, res) => {
        const body = req.body.email;
        getUserEmail(body, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
            })
        });
    },
    getUserByUserId: (req, res) => {
        const id = req.params.id;
        getUserById(id, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
                data: results
            })
        });
    },
    updateUserById: (req, res) => {
        const body = req.body;
        updateUser(body, (err, results) => {
            if(err){
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Failed to update user"
                })
            }
                return res.json({
                success: 1,
                message: "updated Successfully"
            })
        });
    },
    login: (req, res) => {
        const body = req.body;
        getUserByEmail(body.email, async (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            const passwordMatches = Boolean(results) && typeof body.password === "string"
                && await compare(body.password, results.password);
            if(!passwordMatches) {
                return res.status(401).json({
                    success: 0,
                    message: "Invalid email or password"
                });
            }
            const user = withoutPassword(results);
            const jsontoken = sign({ result: user }, process.env.JWT_SECRET, {
                expiresIn: "5h"
            });
            return res.json({
                success: 1,
                message: "login successfully",
                data: user,
                token: jsontoken
            });
        });
    },
    instructordata: (req, res) => {
        const body = req.body;
        getInstructorByEmail(body.email, async (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            const passwordMatches = Boolean(results) && typeof body.password === "string"
                && await compare(body.password, results.password);
            if(!passwordMatches) {
                return res.status(401).json({
                    success: 0,
                    message: "Invalid email or password"
                });
            }
            return res.json({
                success: 1,
                data: withoutPassword(results),
            });
        });
    },
    getUser: (req, res) => {
        getUsers((err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
                data: results
            })
        });
    },
    getCategory: (req, res) => {
        getCategories((err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
                data: results
            })
        });
    },
    ProfileReview: (req, res) => {
        const body = req.body;
        profileReview(body, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            })
        });
    },
    AddInstructor: (req, res) => {
        const body = req.body;
        addInstructor(body, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            return res.status(200).json({
                success: 1,
                data: results
            })
        });
    },
    UpdateUserType: (req, res) => {
        const body = req.body;
        updateUserType(body, (err, results) => {
            if(err){
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Failed to update user"
                })
            }
                return res.json({
                success: 1,
                message: "updated Successfully"
            })
        });
    },
    getInstructorByUserId: (req, res) => {
        const id = req.params.id;
        getInstructorById(id, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
                data: results
            })
        });
    },
    getUserReviewsByUserId: (req, res) => {
        const id = req.params.id;
        getUserReviewsById(id, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
                data: results
            })
        });
    },
    getUserRatingByUserId: (req, res) => {
        const id = req.params.id;
        getUserRatingById(id, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
                data: results
            })
        });
    },
    getUserPasswordById: (req, res) => {
        const body = req.body;
        getUserPassword(body.userid, async (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            const passwordMatches = Boolean(results) && typeof body.pass === "string"
                && await compare(body.pass, results.password);
            if(!passwordMatches) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
            })
        });
    },
    updatePasswordById: async (req, res) => {
        const body = req.body;
        if(typeof body.pass !== "string" || body.pass === "") {
            return missingPassword(res);
        }
        const pass = await hash(body.pass, BCRYPT_ROUNDS);
        updatePassword({ userid: body.userid, pass }, (err, results) => {
            if(err){
                console.log(err);
                return res.status(500).json({
                    success: 0,
                    message: "Database Connection Error"
                });
            }
            if(!results.affectedRows) {
                return res.json({
                    success: 0,
                    message: "Record Not Found"
                });
            }
            return res.json({
                success: 1,
            })
        });
    },
}
