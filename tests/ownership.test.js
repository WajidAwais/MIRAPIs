const request = require("supertest");
const app = require("../app");
const { pool, resetDb, closeDb } = require("./helpers/db");
const { signUp, bearer } = require("./helpers/users");

let owner;
let stranger;
let productId;
let instructorId;
let courseId;
let lessonId;

const product = renterid => ({
    renterid,
    catid: 1,
    brandid: 1,
    title: "Demo field camera",
    description: "Fictional listing for tests",
    product_type: "rent",
    dateadded: "2026-01-15",
    priceperday: 25,
    actualprice: 900
});

beforeAll(async () => {
    await resetDb();
    owner = await signUp();
    stranger = await signUp();

    const created = await request(app).post("/Api/Product").set(bearer(owner.token)).send(product(owner.id));
    productId = created.body.data.insertId;

    await request(app).post("/Api/User/AddInstructor").set(bearer(owner.token))
        .send({ userid: owner.id, expertise: "Lighting", experience: "3 years", description: "Demo" });
    const [rows] = await pool.promise().query("select instructor_id from instructor where user_id=?", [owner.id]);
    instructorId = rows[0].instructor_id;

    const course = await request(app).post("/Api/Course").set(bearer(owner.token)).send({
        instructorid: instructorId, catid: 1, title: "Studio lighting basics",
        description: "Demo course", dateadded: "2026-01-20", price: 40, picture: null
    });
    courseId = course.body.data.insertId;

    const lesson = await request(app).post("/Api/Course/AddLesson").set(bearer(owner.token)).send({
        title: "Key light", status: 1, dateadded: "2026-01-21", videofilename: "video_demo.mp4", courseid: courseId
    });
    lessonId = lesson.body.data.insertId;
});
afterAll(closeDb);

describe("the owner can manage their own records", () => {
    it("created a product, an instructor profile, a course and a lesson", () => {
        expect(productId).toEqual(expect.any(Number));
        expect(courseId).toEqual(expect.any(Number));
        expect(lessonId).toEqual(expect.any(Number));
    });

    it("updates their own product", async () => {
        const res = await request(app).patch("/Api/Product/UpdateProduct").set(bearer(owner.token))
            .send({ ...product(owner.id), productid: productId, title: "Renamed camera" });
        expect(res.body.success).toBe(1);
    });

    it("reads their own listings", async () => {
        const res = await request(app).get(`/Api/Product/ByUserID/${owner.id}`).set(bearer(owner.token));
        expect(res.body.data.map(p => p.title)).toEqual(["Renamed camera"]);
    });
});

describe("another signed-in user is refused", () => {
    const cases = [
        ["edit someone else's profile", "patch", "/Api/User", () => ({ user_id: owner.id, fullname: "Hijacked" })],
        ["change someone else's password", "patch", "/Api/User/UpdatePassword", () => ({ userid: owner.id, pass: "pwned" })],
        ["change someone else's user type", "patch", "/Api/User/UpdateUserType", () => ({ userid: owner.id, usertype: "admin" })],
        ["review under someone else's name", "post", "/Api/User/ProfileReview", () => ({ userid: stranger.id, reviewerid: owner.id, rating: 5 })],
        ["list a product for someone else", "post", "/Api/Product", () => product(owner.id)],
        ["edit someone else's product", "patch", "/Api/Product/UpdateProduct", () => ({ ...product(owner.id), productid: productId })],
        ["disable someone else's product", "patch", "/Api/Product/ByUserID", () => ({ productid: productId, status: 0 })],
        ["add a picture to someone else's product", "post", "/Api/Product/Picture", () => ({ prodid: productId, picname: "x.png", ismain: 1 })],
        ["close a rental they are not part of", "patch", "/Api/Product/UpdateRentRecord", () => ({ product_id: productId })],
        ["rent on someone else's behalf", "post", "/Api/Product/RentRecord", () => ({ renteeid: owner.id, prodid: productId, onrent: 1, days: 2 })],
        ["create a course as someone else's instructor", "post", "/Api/Course", () => ({ instructorid: instructorId, title: "Fake" })],
        ["add a lesson to someone else's course", "post", "/Api/Course/AddLesson", () => ({ courseid: courseId, title: "Fake" })],
        ["disable someone else's course", "patch", "/Api/Course/ByCourseID", () => ({ courseid: courseId, status: 0 })],
        ["disable someone else's lesson", "patch", "/Api/Course/ByLessonID", () => ({ lessonid: lessonId, status: 0 })],
        ["enrol someone else", "post", "/Api/Course/EnrollCourse", () => ({ studentid: owner.id, courseid: courseId })]
    ];

    it.each(cases)("cannot %s", async (_label, method, url, body) => {
        const res = await request(app)[method](url).set(bearer(stranger.token)).send(body());
        expect(res.status).toBe(403);
        expect(res.body.success).toBe(0);
    });

    it.each([
        "/Api/Product/ByUserID", "/Api/Product/OnRentProducts", "/Api/Product/ProductsHistory",
        "/Api/Product/BuyHistory", "/Api/Product/SellHistory", "/Api/Course/EnrolledCourse"
    ])("cannot read %s/<other user>", async url => {
        const res = await request(app).get(`${url}/${owner.id}`).set(bearer(stranger.token));
        expect(res.status).toBe(403);
    });

    it("cannot delete pictures without a token or as a stranger", async () => {
        expect((await request(app).delete(`/Api/Product/DeletePics/${productId}`)).status).toBe(401);
        const res = await request(app).delete(`/Api/Product/DeletePics/${productId}`).set(bearer(stranger.token));
        expect(res.status).toBe(403);
    });

    it("gets 404 for a product that does not exist", async () => {
        const res = await request(app).patch("/Api/Product/ByUserID").set(bearer(stranger.token))
            .send({ productid: 999999, status: 0 });
        expect(res.status).toBe(404);
    });

    it("left the owner's records untouched", async () => {
        const [rows] = await pool.promise().query("select title, status from product where product_id=?", [productId]);
        expect(rows[0]).toEqual({ title: "Renamed camera", status: 1 });
        const [users] = await pool.promise().query("select full_name, user_type from user where user_id=?", [owner.id]);
        expect(users[0].full_name).not.toBe("Hijacked");
        expect(users[0].user_type).toBe("student");
    });
});

describe("rentals", () => {
    it("lets the rentee and then the owner see and close a rental", async () => {
        const rent = await request(app).post("/Api/Product/RentRecord").set(bearer(stranger.token)).send({
            renteeid: stranger.id, prodid: productId, onrent: 1, paymentmethod: "cash",
            address: "2 Example Road", contact: "000-0001", from: "2026-02-01", days: 3
        });
        expect(rent.body.success).toBe(1);

        const onRent = await request(app).get(`/Api/Product/OnRentProducts/${owner.id}`).set(bearer(owner.token));
        expect(onRent.body.data).toEqual([expect.objectContaining({ title: "Renamed camera", days: 3 })]);

        const close = await request(app).patch("/Api/Product/UpdateRentRecord").set(bearer(stranger.token))
            .send({ product_id: productId });
        expect(close.body.success).toBe(1);

        const history = await request(app).get(`/Api/Product/ProductsRenteeHistory/${stranger.id}`).set(bearer(stranger.token));
        expect(history.body.data).toHaveLength(1);
    });
});
