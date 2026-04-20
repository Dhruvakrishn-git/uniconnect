const mongoose = require("mongoose");

const PostSchema = new mongoose.Schema({

user_id:{
type:mongoose.Schema.Types.ObjectId,
ref:"User"
},

content:{
type:String,
required:true
},

anonymous_name:{
type:String,
default:"Anonymous"
},

likes:{
type:Number,
default:0
},

created_at:{
type:Date,
default:Date.now
}

});

module.exports = mongoose.model("Post",PostSchema);