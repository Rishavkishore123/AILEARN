import { submitExamService } from "../services/examServices.js";

export const submitExam = async (req, res, next) => {
  try {
    const result = await submitExamService(req.user.id, req.body);

    res.status(201).json({
      success: true,
      data: result
    });

  } catch (err) {
    next(err);
  }
};
