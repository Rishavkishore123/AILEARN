// import { prisma } from "../config/db.js";
// import bcrypt from "bcryptjs";
// import { generateToken } from "../utils/generateToken.js";

// const register = async (req, res) => {
//   const { name, email, password } = req.body;

//   // check if student already exists
//   const studentExists = await prisma.Student.findUnique({
//     where: { email },
//   });

//   if (studentExists) {
//     return res
//       .status(400)
//       .json({ error: "Student already exists with this email" });
//   }

//   // hash password
//   const salt = await bcrypt.genSalt(10);
//   const hashedPassword = await bcrypt.hash(password, salt);

//   // create student
//   const student = await prisma.Student.create({
//     data: {
//       name,
//       email,
//       password: hashedPassword,
//     },
//   });

//   // generate token
//   const token = generateToken(student.id, res);

//   res.status(201).json({
//     status: "success",
//     data: {
//       student: {
//         id: student.id,
//         name: student.name,
//         email: student.email,
//       },
//       token,
//     },
//   });
// };

// const login = async (req, res) => {
//   const { email, password } = req.body;

//   const student = await prisma.Student.findUnique({
//     where: { email },
//   });

//   if (!student) {
//     return res.status(401).json({ error: "Invalid email or password" });
//   }

//   const isPasswordValid = await bcrypt.compare(password, student.password);

//   if (!isPasswordValid) {
//     return res.status(401).json({ error: "Invalid email or password" });
//   }

//   const token = generateToken(student.id, res);

//   res.status(200).json({
//     status: "Login Successful",
//   });
// };

// const logout = async (req, res) => {
//   res.cookie("jwt", "", {
//     httpOnly: true,
//     expires: new Date(0),
//   });

//   res.status(200).json({
//     status: "success",
//     message: "Logged out successfully",
//   });
// };

// export { register, login, logout };


import { prisma } from "../config/db.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../utils/generateToken.js";

/* ---------------- REGISTER ---------------- */

const register = async (req, res) => {
  const { name, email, password } = req.body;

  const studentExists = await prisma.Student.findUnique({
    where: { email },
  });

  if (studentExists) {
    return res
      .status(400)
      .json({ error: "Student already exists with this email" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const student = await prisma.Student.create({
    data: {
      name,
      email,
      password: hashedPassword,
    },
  });

  const token = generateToken(student.id);

  res.status(201).json({
    success: true,
    token, // 🔥 RETURN TOKEN
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
    },
  });
};

/* ---------------- LOGIN ---------------- */

const login = async (req, res) => {
  const { email, password } = req.body;

  const student = await prisma.Student.findUnique({
    where: { email },
  });

  if (!student) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const isPasswordValid = await bcrypt.compare(password, student.password);

  if (!isPasswordValid) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const token = generateToken(student.id);

  res.status(200).json({
    success: true,
    token, // 🔥 RETURN TOKEN
    student: {
      id: student.id,
      name: student.name,
      email: student.email,
    },
  });
};

/* ---------------- LOGOUT ---------------- */
// Header-based auth → frontend handles logout
const logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

export { register, login, logout };
