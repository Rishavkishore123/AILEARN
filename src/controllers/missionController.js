import {
  generateMissionTestService,
  submitMissionTestService
} from "../services/missionServices.js";

export const generateMissionTest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { exam, topics, dayNumber, studyPlanId } = req.body;

    const test = await generateMissionTestService({
      userId,
      exam,
      topics,
      dayNumber,
      studyPlanId
    });

    res.json(test);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const submitMissionTest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { missionTestId, userAnswers } = req.body;

    const result = await submitMissionTestService({
      userId,
      missionTestId,
      userAnswers
    });

    res.json(result);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
