const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({

    itemName: String,

    description: String,

    location: String,

    category: String,

    status: String,

    image: String,

    userId: String,

    claimStatus: {
        type: String,
        default: "Not Claimed"
    }

});

module.exports = mongoose.model("Item", itemSchema);