// import jwt from "jsonwebtoken";

// export const generateToken = (userId, res) => {
//   const payload = { id: userId };
//   const token = jwt.sign(payload, process.env.JWT_SECRET, {
//     expiresIn: process.env.JWT_EXPIRES_IN || "7d",
//   });

//   res.cookie("jwt", token, {
//     httpOnly: true,
//     secure: process.env.NODE_ENV === "production",
//     sameSite: "strict",
//     maxAge: 1000 * 60 * 60 * 24 * 7,
//   });
//   return token;
// };


import jwt from "jsonwebtoken";

// export const generateToken = (userId) => {
//   return jwt.sign(
//     { id: userId },
//     process.env.JWT_SECRET,
//     {
//       expiresIn: process.env.JWT_EXPIRES_IN || "1d",
//     }
//   );
// };

export const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      institutionId: user.institutionId ?? null,
      //teacherId: user.teacherId ?? null
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};