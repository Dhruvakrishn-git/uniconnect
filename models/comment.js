const mongoose = require("mongoose");

const CommentSchema = new mongoose.Schema({

post_id:{
type:mongoose.Schema.Types.ObjectId,
ref:"Post"
},

user_id:{
type:mongoose.Schema.Types.ObjectId,
ref:"User"
},

content:{
type:String,
required:true
},

created_at:{
type:Date,
default:Date.now
}

});

module.exports = mongoose.model("Comment",CommentSchema);