const { createProduct, createProdpic, getAllProd,getProductByUserID,disableProduct,updateProduct,updatePicture,getPicsByProd,
        rentProdRecord,
        sellProdRecord,
        onRentProductsByUserId,
        ProductsHistoryRentee,
        onRentProductsByRentee,
        updateRentRecordStatus,
        ProductsHistoryByUserId,
        BuyProductsHistory,
        SellProductsHistory,
        ProductReview,
        getProductRatingByUserId,
        getProductReviewsByUserId,
        DeletePics,
        getAllProds
    } = require("./prod.controller");

const router = require("express").Router();
const { checkToken } = require("../../Auth/token_validation");
const { requireSelf, productOwner, rentalParty } = require("../../Auth/ownership");

const selfInPath = requireSelf(req => req.params.id);

router.post("/",checkToken,requireSelf(req => req.body.renterid),createProduct);
router.post("/Picture",checkToken,productOwner(req => req.body.prodid),createProdpic);
router.get("/",getAllProd);

router.get("/ByUserID/:id",checkToken,selfInPath,getProductByUserID);
router.patch("/ByUserID",checkToken,productOwner(req => req.body.productid),disableProduct);

router.get("/Picture/:id",checkToken,getPicsByProd);
router.post("/RentRecord",checkToken,requireSelf(req => req.body.renteeid),rentProdRecord);

router.post("/SellRecord",checkToken,requireSelf(req => req.body.buyerid),sellProdRecord);

router.patch("/UpdateProduct",checkToken,productOwner(req => req.body.productid),updateProduct);
router.patch("/UpdatePicture",checkToken,productOwner(req => req.body.prodid),updatePicture);

router.get("/OnRentProducts/:id",checkToken,selfInPath,onRentProductsByUserId);
router.get("/ProductsHistory/:id",checkToken,selfInPath,ProductsHistoryByUserId);

router.get("/ProductsRenteeHistory/:id",checkToken,selfInPath,ProductsHistoryRentee);
router.get("/OnRentProductsRentee/:id",checkToken,selfInPath,onRentProductsByRentee);
router.patch("/UpdateRentRecord",checkToken,rentalParty(req => req.body.product_id),updateRentRecordStatus);

router.get("/BuyHistory/:id",checkToken,selfInPath,BuyProductsHistory);
router.get("/SellHistory/:id",checkToken,selfInPath,SellProductsHistory);

router.post("/ProductReview",checkToken,requireSelf(req => req.body.renteeid),ProductReview);

router.get("/GetReviews/:id",getProductReviewsByUserId);
router.get("/GetRating/:id",getProductRatingByUserId);

router.delete("/DeletePics/:id",checkToken,productOwner(req => req.params.id),DeletePics);

router.get("/All",checkToken,getAllProds);

module.exports = router;
