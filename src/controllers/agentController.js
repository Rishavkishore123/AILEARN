import { generateStudyPlanAgent } from "../services/studyplanagentServices.js";

export const generateStudyPlan = async (req, res) => {
  try {
    const userId = req.user.id;

    const { type, topics, pace, exam } = req.body;

    if (!type || !pace) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const plan = await generateStudyPlanAgent({
      userId,
      exam,
      type,
      topics,
      pace
    });

    res.status(201).json(plan);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to generate plan" });
  }
};
