const express=require('express');
const app=express();


app.get("/",(req, xyz)=>{
    xyz.send("server is running fine");
})


app.listen(7699,()=>{
    console.log("Server is running on port number")
})

