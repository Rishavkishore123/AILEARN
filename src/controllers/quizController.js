import { generateQuizFromContext } from "../ai/quizGenAI.js";

export const generateQuizController = async (req, res) => {
  try {
    const { content, config } = req.body;

    if (!content || !config) {
      return res.status(400).json({
        success: false,
        message: "content and config are required"
      });
    }

    const logs = [];

    const result = await generateQuizFromContext(
      content,
      config,
      (log) => logs.push(log)
    );

    return res.status(200).json({
      success: true,
      data: result,
      logs
    });

  } catch (error) {
    console.error("Quiz generation failed:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error"
    });
  }
};
