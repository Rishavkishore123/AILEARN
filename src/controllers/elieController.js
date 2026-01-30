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

