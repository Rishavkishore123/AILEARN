import { expandDayAgent } from "../services/startMissionServices.js";

export const expandDayController = async (req, res) => {
  try {
    const { day, focusTitle, exam } = req.body;

    if (!day || !focusTitle || !exam) {
      return res.status(400).json({
        message: "Missing required fields"
      });
    }

    const detailedMaterial = await expandDayAgent({
      day,
      focusTitle,
      exam
    });

    res.status(200).json({
      study_material: detailedMaterial
    });

  } catch (error) {
    console.error("Expand Day Error:", error);
    res.status(500).json({
      message: "Failed to generate lesson"
    });
  }
};
