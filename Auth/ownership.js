const pool = require("../config/database");

const isCaller = (req, userId) =>
    userId !== undefined && userId !== null && String(userId) === String(req.user.user_id);

const forbidden = res => res.status(403).json({
    success: 0,
    message: "You can only act on your own records"
});

// The id taken from the request (body or URL) must be the caller's own user id.
const requireSelf = pickUserId => (req, res, next) =>
    isCaller(req, pickUserId(req)) ? next() : forbidden(res);

// ownerQuery selects `owner_id` rows for the record; the caller must be one of them.
const requireOwner = (ownerQuery, pickParams) => async (req, res, next) => {
    try {
        const [rows] = await pool.promise().query(ownerQuery, pickParams(req));
        if(!rows.length) {
            return res.status(404).json({ success: 0, message: "Record Not Found" });
        }
        return rows.some(row => isCaller(req, row.owner_id)) ? next() : forbidden(res);
    } catch (err) {
        return next(err);
    }
};

const productOwner = pick => requireOwner(
    `select renter_id as owner_id from product where product_id = ?`,
    req => [pick(req)]
);

// A rental can be closed by the product owner or by whoever currently rents it.
const rentalParty = pick => requireOwner(
    `select renter_id as owner_id from product where product_id = ?
     union
     select rentee_id from rent_record where product_id = ? and on_rent = 1`,
    req => [pick(req), pick(req)]
);

const instructorOwner = pick => requireOwner(
    `select user_id as owner_id from instructor where instructor_id = ?`,
    req => [pick(req)]
);

const courseOwner = pick => requireOwner(
    `select i.user_id as owner_id from course c
     join instructor i on (c.instructor_id = i.instructor_id)
     where c.course_id = ?`,
    req => [pick(req)]
);

const lessonOwner = pick => requireOwner(
    `select i.user_id as owner_id from lesson l
     join course c on (l.course_id = c.course_id)
     join instructor i on (c.instructor_id = i.instructor_id)
     where l.lesson_id = ?`,
    req => [pick(req)]
);

module.exports = { requireSelf, productOwner, rentalParty, instructorOwner, courseOwner, lessonOwner };
