import { QUESTIONS_PER_GAME, type PublicQuestion, type QuestionSign } from "@repo/common";
import type { Question } from "./types";

const SIGNS: QuestionSign[] = ["ADD", "SUBTRACT", "MULTIPLY", "DIVIDE"];

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

export const generateQuestion = (): Question => {
  const sign = SIGNS[randInt(0, SIGNS.length - 1)]!;
  let operation1: number;
  let operation2: number;
  let answer: number;

  switch (sign) {
    case "DIVIDE":
      operation2 = randInt(2, 9);
      answer = randInt(1, 10);
      operation1 = operation2 * answer;
      break;
    case "SUBTRACT":
      operation1 = randInt(10, 59);
      operation2 = randInt(1, operation1 - 1);
      answer = operation1 - operation2;
      break;
    case "MULTIPLY":
      operation1 = randInt(2, 11);
      operation2 = randInt(2, 10);
      answer = operation1 * operation2;
      break;
    case "ADD":
      operation1 = randInt(5, 49);
      operation2 = randInt(5, 49);
      answer = operation1 + operation2;
      break;
  }

  return { id: crypto.randomUUID(), sign, operation1, operation2, answer };
};

export const generateQuestions = (count = QUESTIONS_PER_GAME): Question[] =>
  Array.from({ length: count }, generateQuestion);

/** Strip the answer so it never reaches the client. */
export const toPublicQuestion = ({ answer: _answer, ...rest }: Question): PublicQuestion => rest;
