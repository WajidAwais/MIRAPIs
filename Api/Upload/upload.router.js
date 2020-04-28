const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");
const { Jimp } = require("jimp");

const { checkToken } = require("../../Auth/token_validation");

const UPLOAD_ROOT = process.env.UPLOAD_DIR || path.join(__dirname, "../../upload");
const MB = 1024 * 1024;

// The stored extension comes from this allowlist, never from the client's file name,
// so an upload cannot pick its own path or become a served .html/.js file.
const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png" };
const VIDEO_TYPES = { "video/mp4": ".mp4", "video/webm": ".webm" };

const KINDS = {
    product:   { field: "product",   dir: "images",     route: "/product",   types: IMAGE_TYPES, maxBytes: 5 * MB,   image: true },
    avatar:    { field: "avatar",    dir: "Avatars",    route: "/avatar",    types: IMAGE_TYPES, maxBytes: 2 * MB,   image: true },
    coursepic: { field: "coursepic", dir: "CoursePics", route: "/coursepic", types: IMAGE_TYPES, maxBytes: 5 * MB,   image: true },
    video:     { field: "video",     dir: "Videos",     route: "/video",     types: VIDEO_TYPES, maxBytes: 200 * MB, image: false }
};

class UploadRejected extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const uploaderFor = kind => {
    const destination = path.join(UPLOAD_ROOT, kind.dir);
    fs.mkdirSync(destination, { recursive: true });
    return multer({
        storage: multer.diskStorage({
            destination,
            filename: (req, file, cb) => cb(null,
                `${file.fieldname}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}${kind.types[file.mimetype]}`)
        }),
        limits: { fileSize: kind.maxBytes, files: 1 },
        fileFilter: (req, file, cb) => kind.types[file.mimetype]
            ? cb(null, true)
            : cb(new UploadRejected(415, `Unsupported file type; allowed: ${Object.keys(kind.types).join(", ")}`))
    }).single(kind.field);
};

const reject = (res, status, message) => res.status(status).json({ success: 0, message });

const receiveFile = kind => {
    const upload = uploaderFor(kind);
    return (req, res, next) => upload(req, res, err => {
        if(err instanceof multer.MulterError) {
            return reject(res, err.code === "LIMIT_FILE_SIZE" ? 413 : 400, err.message);
        }
        if(err instanceof UploadRejected) {
            return reject(res, err.status, err.message);
        }
        if(err) {
            return next(err);
        }
        if(!req.file) {
            return reject(res, 400, `Send the file in the "${kind.field}" form field`);
        }
        return next();
    });
};

// Decoding and re-encoding proves the file is an image and drops anything appended to it.
const resizeImage = async file => {
    const image = await Jimp.read(file.path);
    image.contain({ w: 300, h: 300 });
    await image.write(file.path, { quality: 90 });
};

const VIDEO_SIGNATURES = {
    ".mp4": header => header.toString("latin1", 4, 8) === "ftyp",
    ".webm": header => header.readUInt32BE(0) === 0x1a45dfa3
};

const checkVideo = async file => {
    const handle = await fs.promises.open(file.path, "r");
    try {
        const { buffer, bytesRead } = await handle.read(Buffer.alloc(12), 0, 12, 0);
        const matches = VIDEO_SIGNATURES[path.extname(file.filename)];
        if(bytesRead < 12 || !matches(buffer)) {
            throw new Error("content does not match the declared video type");
        }
    } finally {
        await handle.close();
    }
};

const storeFile = kind => async (req, res) => {
    try {
        await (kind.image ? resizeImage(req.file) : checkVideo(req.file));
    } catch (err) {
        await fs.promises.rm(req.file.path, { force: true });
        return reject(res, 415, `The uploaded ${kind.field} could not be read: ${err.message}`);
    }
    return res.json({
        success: 1,
        file_name: req.file.filename,
        [`${kind.field}_url`]: `${req.protocol}://${req.get("host")}${kind.route}/${req.file.filename}`
    });
};

const serveDir = kind => express.static(path.join(UPLOAD_ROOT, kind.dir), {
    setHeaders: res => res.set("X-Content-Type-Options", "nosniff")
});

const router = express.Router();

router.use(KINDS.product.route, serveDir(KINDS.product));
router.post("/upload", checkToken, receiveFile(KINDS.product), storeFile(KINDS.product));

// Avatars are uploaded during sign-up, before the user has a token.
router.use(KINDS.avatar.route, serveDir(KINDS.avatar));
router.post("/avatarUpload", receiveFile(KINDS.avatar), storeFile(KINDS.avatar));

router.use(KINDS.coursepic.route, serveDir(KINDS.coursepic));
router.post("/coursepicUpload", checkToken, receiveFile(KINDS.coursepic), storeFile(KINDS.coursepic));

router.use(KINDS.video.route, serveDir(KINDS.video));
router.post("/videoUpload", checkToken, receiveFile(KINDS.video), storeFile(KINDS.video));

module.exports = router;
