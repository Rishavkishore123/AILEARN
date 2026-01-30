// import jwt from "jsonwebtoken";
// import { prisma } from "../config/db.js";

// // Read the token from the request
// // Check if token is valid
// export const authMiddleware = async (req, res, next) => {
//   let token;

//   if (
//     req.headers.authorization &&
//     req.headers.authorization.startsWith("Bearer")
//   ) {
//     token = req.headers.authorization.split(" ")[1];
//   } else if (req.cookies?.jwt) {
//     token = req.cookies.jwt;
//   }

//   if (!token) {
//     return res.status(401).json({ error: "Not authorized, no token provided" });
//   }

//   try {
//     // Verify token and extract the user Id
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);

//     const user = await prisma.user.findUnique({
//       where: { id: decoded.id },
//     });

//     if (!user) {
//       return res.status(401).json({ error: "User no longer exists" });
//     }

//     req.user = user;
//     next();
//   } catch (err) {
//     return res.status(401).json({ error: "Not authorized, token failed" });
//   }
// };



import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";

export const authMiddleware = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 🔥 MATCH MODEL NAME
    const student = await prisma.Student.findUnique({
      where: { id: decoded.id },
    });

    if (!student) {
      return res.status(401).json({ error: "Student not found" });
    }

    req.user = student; // OR req.student
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
};

