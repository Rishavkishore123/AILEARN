import bcrypt from "bcrypt";
import { prisma } from "../config/db.js";
import { generateToken } from "../utils/generateToken.js";
import crypto from "crypto";



export const createSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existing = await prisma.user.findFirst({
      where: { role: "SUPER_ADMIN" },
    });

    // if (existing) {
    //   return res.status(400).json({
    //     message: "Super Admin already exists",
    //   });
    // }

    const hashedPassword = await bcrypt.hash(password, 10);

    const superAdmin = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "SUPER_ADMIN",
      },
    });

    //const token=generateToken(superAdmin)

    res.status(201).json({
        message: "Super Admin created",
        superAdmin
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// 🔐 Super Admin Login
export const loginSuperAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || user.role !== "SUPER_ADMIN") {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken(user);


    res.status(200).json({
      message: "Super Admin login successful",
      email:email,
      password:password,
      token,
    });



  } catch (error) {
    console.error("Super Admin Login Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};


// 🏫 Create Institution
// export const createInstitution = async (req, res) => {
//   try {
//     const { name, email, password } = req.body;
//     console.log(req.body)

//     const institution = await prisma.institution.create({
//       data: { name, email, createdAt },
//     });

//     console.log(institution)

//     const hashedPassword = await bcrypt.hash(password, 10);

//     const institutionUser = await prisma.user.create({
//       data: {
//         name,
//         email,
//         password: hashedPassword,
//         role: "INSTITUTION",
//         institutionId: institution.id,
//       },
//     });

//     //const token = generateToken(institutionUser);

//     res.status(201).json({
//       message: "Institution created successfully",
//       institution,
//       credentials: {
//         name,
//         email,
//         password,
//         createdAt // return same password sent
//       }
//     });


//   } catch (error) {
//     res.status(500).json({ message: "Error creating institution" });
//   }
// };

export const createInstitution = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    // Create Institution (NO password here)
    const institution = await prisma.institution.create({
      data: { name, email},
    });

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create Institution Admin User
    const institutionUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "INSTITUTION",
        institutionId: institution.id,
      },
    });

    res.status(201).json({
      message: "Institution created successfully",
      institution,
    // tempPassword: generatedPassword
    });

  } catch (error) {

    if (error.code === "P2002") {
      return res.status(400).json({
        message: "Email already exists"
      });
    }

    console.error(error);
    res.status(500).json({
      
      message: "Error creating institution"
    });
  }
};

// login institution

export const loginInstitution = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    //const token = generateToken(user);

    res.status(200).json({
      message: "Login successful",
      role: user.role,
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};