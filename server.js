const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");

const User = require("./models/User");
const Item = require("./models/Item");

const app = express();


// ================= DATABASE CONNECTION =================

mongoose.connect("mongodb://127.0.0.1:27017/lostfound")
.then(() => console.log("MongoDB Connected"))
.catch((err) => console.log(err));


// ================= MIDDLEWARE =================

app.set("view engine", "ejs");

app.use(express.urlencoded({ extended: true }));

app.use(express.static("public"));

app.use(session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: false
}));


// ================= MULTER IMAGE UPLOAD =================

const storage = multer.diskStorage({

    destination: function(req, file, cb) {
        cb(null, "public/uploads");
    },

    filename: function(req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }

});

const upload = multer({ storage: storage });


// ================= HOME PAGE =================

app.get("/", (req, res) => {
    res.render("index");
});


// ================= REGISTER =================

app.get("/register", (req, res) => {
    res.render("register");
});

app.post("/register", async (req, res) => {

    const hashedPassword = await bcrypt.hash(req.body.password, 10);

    const user = new User({

        name: req.body.name,
        email: req.body.email,
        password: hashedPassword,
        department: req.body.department,
        contact: req.body.contact

    });

    await user.save();

    res.redirect("/login");

});


// ================= LOGIN =================

app.get("/login", (req, res) => {
    res.render("login");
});

app.post("/login", async (req, res) => {

    const user = await User.findOne({
        email: req.body.email
    });

    if (!user) {
        return res.send("User not found");
    }

    const isMatch = await bcrypt.compare(
        req.body.password,
        user.password
    );

    if (!isMatch) {
        return res.send("Wrong password");
    }

    req.session.user = user;

    res.redirect("/");

});


// ================= ADD ITEM =================

app.get("/add-item", (req, res) => {
    res.render("addItem");
});

app.post("/add-item", upload.single("image"), async (req, res) => {

    let imageName = "";

    if (req.file) {
        imageName = req.file.filename;
    }

    const item = new Item({

        itemName: req.body.itemName,
        description: req.body.description,
        location: req.body.location,
        category: req.body.category,
        status: req.body.status,
        image: imageName,
        userId: req.session.user?._id,

        claimStatus: "Not Claimed"

    });

    await item.save();

    res.redirect("/items");

});


// ================= VIEW ITEMS =================

app.get("/items", async (req, res) => {

    const items = await Item.find();

    res.render("items", { items });

});


// ================= SEARCH ITEMS =================

app.get("/search", async (req, res) => {

    const keyword = req.query.keyword;

    const items = await Item.find({

        $or: [

            {
                itemName: {
                    $regex: keyword,
                    $options: "i"
                }
            },

            {
                category: {
                    $regex: keyword,
                    $options: "i"
                }
            }

        ]

    });

    res.render("items", { items });

});


// ================= CLAIM ITEM =================

app.post("/claim/:id", async (req, res) => {

    await Item.findByIdAndUpdate(req.params.id, {

        claimStatus: "Claim Requested"

    });

    res.redirect("/items");

});


// ================= ADMIN PANEL =================

app.get("/admin", async (req, res) => {

    const items = await Item.find();

    const users = await User.find();

    res.render("admin", {

        items,
        users

    });

});


// ================= DELETE ITEM =================

app.post("/delete-item/:id", async (req, res) => {

    await Item.findByIdAndDelete(req.params.id);

    res.redirect("/admin");

});


// ================= LOGOUT =================

app.get("/logout", (req, res) => {

    req.session.destroy();

    res.redirect("/login");

});


// ================= SERVER =================

app.listen(3000, () => {

    console.log("Server running on port 3000");

});