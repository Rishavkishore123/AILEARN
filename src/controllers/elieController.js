// // src/controllers/elie.controller.js
// import { chatWithElie } from "../services/eliechatServices.js";

// export const chatController = async (req, res) => {
//   try {
//     const { userId, message } = req.body;

//     // Basic validation (controller responsibility)
//     if (!userId || !message) {
//       return res.status(400).json({
//         success: false,
//         error: "userId and message are required",
//       });
//     }

//     const reply = await chatWithElie(userId, message);

//     return res.status(200).json({
//       success: true,
//       reply,
//     });
//   } catch (error) {
//     console.error("Elie chat controller error:", error);

//     return res.status(500).json({
//       success: false,
//       error: "Elie failed to respond",
//     });
//   }
// };



// src/controllers/elie.controller.js
import { chatWithElie } from "../services/eliechatServices.js";
import { prisma } from "../config/db.js";

export const chatController = async (req, res) => {
  try {
    const userId = req.user.id;   // ✅ comes from backend
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: "message is required",
      });
    }

    const reply = await chatWithElie(userId, message);

    return res.status(200).json({
      success: true,
      reply,
    });
  } catch (error) {
    console.error("Elie chat controller error:", error);
    return res.status(500).json({
      success: false,
      error: "Elie failed to respond",
    });
  }
};



export const getChatHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    const messages = await prisma.elieChatMessage.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });

    return res.status(200).json({
      success: true,
      messages,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch chat history" });
  }
};
