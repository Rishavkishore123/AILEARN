import {prisma} from "../config/db.js";
import { updateWeakAreas } from "./eliememoryServices.js";

export const submitExamService = async (userId, data) => {

  const { exam, subject, questions, userAnswers } = data;

  let correct = 0;
  const weakTopics = [];

  questions.forEach((q, i) => {
    if (userAnswers[i] === q.answer) correct++;
    else weakTopics.push(q.topic);
  });

  const accuracy = (correct / questions.length) * 100;

  const result = await prisma.examResult.create({
    data: {
      userId,
      exam,
      subject,
      score: accuracy,
      totalQuestions: questions.length,
      accuracy,
      questions,
      userAnswers
    }
  });

  // 🔥 AI memory update hook
  await updateWeakAreas(userId, weakTopics, accuracy);

  return result;
};
