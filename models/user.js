const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({

name: String,

email: String,

password: String,

college_id: String,

id_card_image: String,

verified: {
type: Boolean,
default: false
}

});

module.exports = mongoose.model("User", UserSchema);