import type { Question, questionSign } from "./types";

export const generateQuestions = (): Question[] => {
  const signs: questionSign[] = ["PLUS", "MINUS", "MULTIPLICATION", "DIVIDE"];
  const questions: Question[] = [];

  for (let i = 0; i < 6; i++) {
    const sign = signs[Math.floor(Math.random() * signs.length)]!;
    let op1 = 0;
    let op2 = 0;
    let answer = 0;

    if (sign === "DIVIDE") {
      op2 = Math.floor(Math.random() * 8) + 2; // 2 to 9
      answer = Math.floor(Math.random() * 10) + 1; // 1 to 10
      op1 = op2 * answer;
    } else if (sign === "MINUS") {
      op1 = Math.floor(Math.random() * 50) + 10;
      op2 = Math.floor(Math.random() * (op1 - 1)) + 1;
      answer = op1 - op2;
    } else if (sign === "MULTIPLICATION") {
      op1 = Math.floor(Math.random() * 10) + 2; // 2 to 11
      op2 = Math.floor(Math.random() * 9) + 2; // 2 to 10
      answer = op1 * op2;
    } else {
      op1 = Math.floor(Math.random() * 45) + 5;
      op2 = Math.floor(Math.random() * 45) + 5;
      answer = op1 + op2;
    }

    questions.push({
      id: crypto.randomUUID(),
      sign,
      operation1: op1,
      operation2: op2,
      answer,
    });
  }

  return questions;
};