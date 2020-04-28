const { createUser, getUserByUserId, updateUserById, login, instructordata, getUser,getCategory, getEmail, ProfileReview, AddInstructor, UpdateUserType, getInstructorByUserId, getUserReviewsByUserId, getUserRatingByUserId, getUserPasswordById, updatePasswordById} = require("./user.controller");
const router = require("express").Router();

const { checkToken } = require("../../Auth/token_validation");
const { requireSelf } = require("../../Auth/ownership");

router.post("/",createUser);
router.get("/",getUser);
router.patch("/",checkToken,requireSelf(req => req.body.user_id),updateUserById);
router.get("/cat",checkToken,getCategory);
router.get("/:id",getUserByUserId);
router.post("/Email",getEmail);

router.post("/ProfileReview",checkToken,requireSelf(req => req.body.reviewerid),ProfileReview);

router.post("/AddInstructor",checkToken,requireSelf(req => req.body.userid),AddInstructor);
router.patch("/UpdateUserType",checkToken,requireSelf(req => req.body.userid),UpdateUserType);
router.get("/GetInstructor/:id",getInstructorByUserId);

router.post("/instructordata",instructordata);

router.get("/GetReviews/:id",getUserReviewsByUserId);
router.get("/GetRating/:id",getUserRatingByUserId);

router.post("/Password",checkToken,requireSelf(req => req.body.userid),getUserPasswordById);
router.patch("/UpdatePassword",checkToken,requireSelf(req => req.body.userid),updatePasswordById);

router.post("/login",login);

module.exports = router;
