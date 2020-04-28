-- MIRAPIs schema, reconstructed from the queries in Api/*/*.service.js.
-- Columns the code never names directly (category and brand labels) are
-- the only guesses; everything else matches what the services read and write.

CREATE TABLE IF NOT EXISTS user (
    user_id     INT AUTO_INCREMENT PRIMARY KEY,
    full_name   VARCHAR(120) NOT NULL,
    user_type   VARCHAR(30)  NOT NULL DEFAULT 'student',
    email       VARCHAR(190) NOT NULL UNIQUE,
    password    VARCHAR(100) NOT NULL,
    phone       VARCHAR(30),
    address     VARCHAR(255),
    gender      VARCHAR(20),
    status      TINYINT      NOT NULL DEFAULT 1,
    avatar      VARCHAR(255),
    about       TEXT
);

CREATE TABLE IF NOT EXISTS instructor (
    instructor_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT NOT NULL,
    expertise     VARCHAR(120),
    experience    VARCHAR(120),
    description   TEXT,
    FOREIGN KEY (user_id) REFERENCES user (user_id)
);

CREATE TABLE IF NOT EXISTS category (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    cat_name    VARCHAR(80) NOT NULL,
    cat_status  TINYINT     NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS brand (
    brand_id   INT AUTO_INCREMENT PRIMARY KEY,
    brand_name VARCHAR(80) NOT NULL,
    status     TINYINT     NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS product (
    product_id    INT AUTO_INCREMENT PRIMARY KEY,
    renter_id     INT NOT NULL,
    category_id   INT,
    brand_id      INT,
    title         VARCHAR(150) NOT NULL,
    description   TEXT,
    product_type  VARCHAR(10) NOT NULL,
    date_added    DATETIME,
    status        TINYINT NOT NULL DEFAULT 1,
    price_per_day DECIMAL(10, 2),
    actual_price  DECIMAL(10, 2),
    FOREIGN KEY (renter_id) REFERENCES user (user_id)
);

CREATE TABLE IF NOT EXISTS picture (
    picture_id        INT AUTO_INCREMENT PRIMARY KEY,
    product_id        INT NOT NULL,
    picture_file_name VARCHAR(255) NOT NULL,
    is_main_picture   TINYINT NOT NULL DEFAULT 0,
    FOREIGN KEY (product_id) REFERENCES product (product_id)
);

CREATE TABLE IF NOT EXISTS rent_record (
    rent_id          INT AUTO_INCREMENT PRIMARY KEY,
    rentee_id        INT NOT NULL,
    product_id       INT NOT NULL,
    on_rent          TINYINT NOT NULL DEFAULT 1,
    payment_method   VARCHAR(40),
    shipment_address VARCHAR(255),
    contact_number   VARCHAR(30),
    rent_from        DATETIME,
    days             INT,
    FOREIGN KEY (rentee_id) REFERENCES user (user_id),
    FOREIGN KEY (product_id) REFERENCES product (product_id)
);

CREATE TABLE IF NOT EXISTS sell_record (
    sell_id          INT AUTO_INCREMENT PRIMARY KEY,
    buyer_id         INT NOT NULL,
    product_id       INT NOT NULL,
    payment_method   VARCHAR(40),
    shipment_address VARCHAR(255),
    contact_number   VARCHAR(30),
    sell_date        DATETIME,
    FOREIGN KEY (buyer_id) REFERENCES user (user_id),
    FOREIGN KEY (product_id) REFERENCES product (product_id)
);

CREATE TABLE IF NOT EXISTS product_review (
    review_id  INT AUTO_INCREMENT PRIMARY KEY,
    rentee_id  INT NOT NULL,
    renter_id  INT NOT NULL,
    product_id INT NOT NULL,
    rating     TINYINT NOT NULL,
    comment    TEXT,
    date_added DATETIME
);

CREATE TABLE IF NOT EXISTS profile_review (
    review_id   INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL,
    reviewer_id INT NOT NULL,
    rating      TINYINT NOT NULL,
    comment     TEXT,
    date_added  DATETIME
);

CREATE TABLE IF NOT EXISTS course (
    course_id     INT AUTO_INCREMENT PRIMARY KEY,
    instructor_id INT NOT NULL,
    category_id   INT,
    title         VARCHAR(150) NOT NULL,
    description   TEXT,
    date_added    DATETIME,
    status        TINYINT NOT NULL DEFAULT 1,
    price         DECIMAL(10, 2),
    course_pic    VARCHAR(255),
    FOREIGN KEY (instructor_id) REFERENCES instructor (instructor_id)
);

CREATE TABLE IF NOT EXISTS lesson (
    lesson_id       INT AUTO_INCREMENT PRIMARY KEY,
    title           VARCHAR(150) NOT NULL,
    status          TINYINT NOT NULL DEFAULT 1,
    date_added      DATETIME,
    video_file_name VARCHAR(255),
    course_id       INT NOT NULL,
    FOREIGN KEY (course_id) REFERENCES course (course_id)
);

CREATE TABLE IF NOT EXISTS enroll_course (
    enroll_id   INT AUTO_INCREMENT PRIMARY KEY,
    student_id  INT NOT NULL,
    course_id   INT NOT NULL,
    enroll_date DATETIME,
    FOREIGN KEY (student_id) REFERENCES user (user_id),
    FOREIGN KEY (course_id) REFERENCES course (course_id)
);

CREATE TABLE IF NOT EXISTS course_review (
    review_id   INT AUTO_INCREMENT PRIMARY KEY,
    course_id   INT NOT NULL,
    reviewer_id INT NOT NULL,
    rating      TINYINT NOT NULL,
    comment     TEXT,
    date_added  DATETIME
);
