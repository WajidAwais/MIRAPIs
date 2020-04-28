const { createCourse, getAllCourses, AddLesson, getLessonByCourseID, getTotalVideosByCourseID,enrollCourse,disableCourse, getEnrolledCourse, CourseReview,
        getUserID,
        getCourseRatingByUserId,
        getCourseReviewsByUserId,
        getEnrolled,
        disableLesson,
        getAllCourse
    } = require("./course.controller");
const router = require("express").Router();

const { checkToken } = require("../../Auth/token_validation");
const { requireSelf, instructorOwner, courseOwner, lessonOwner } = require("../../Auth/ownership");

router.post("/",checkToken,instructorOwner(req => req.body.instructorid),createCourse);
router.get("/",getAllCourses);

router.patch("/ByCourseID",checkToken,courseOwner(req => req.body.courseid),disableCourse);

router.post("/AddLesson",checkToken,courseOwner(req => req.body.courseid),AddLesson);

router.get("/LessonByCourseId/:id",checkToken,getLessonByCourseID);
router.get("/TotalVideos/:id",getTotalVideosByCourseID);
router.post("/EnrollCourse",checkToken,requireSelf(req => req.body.studentid),enrollCourse);

router.get("/EnrolledCourse/:id",checkToken,requireSelf(req => req.params.id),getEnrolledCourse);

router.post("/CourseReview",checkToken,requireSelf(req => req.body.reviewerid),CourseReview);

router.get("/UserId/:id",getUserID);

router.get("/GetReviews/:id",getCourseReviewsByUserId);
router.get("/GetRating/:id",getCourseRatingByUserId);

router.get("/GetEnrolledCourse/:sid/:cid",getEnrolled);

router.patch("/ByLessonID",checkToken,lessonOwner(req => req.body.lessonid),disableLesson);

router.get("/All",checkToken,getAllCourse);

module.exports = router;
