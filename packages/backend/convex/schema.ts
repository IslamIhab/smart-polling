import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const pollQuestionType = v.union(v.literal("single-choice"), v.literal("multiple-choice"), v.literal("text"));

export const pollQuestionReliesOn = v.optional(
  v.object({
    questionId: v.id("pollQuestion"),
    condition: v.string(),
  }),
);

export default defineSchema({
  ...authTables,
  poll: defineTable({
    title: v.string(),
    description: v.string(),
    visibility: v.union(v.literal("public"), v.literal("private")),
    isAnonymousAllowed: v.boolean(),
    createdBy: v.id("users"),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
  })
    .index("by_visibility", ["visibility"])
    .index("by_user", ["createdBy"]),
  pollQuestion: defineTable({
    pollId: v.id("poll"),
    order: v.number(),
    type: pollQuestionType,
    question: v.string(),
    options: v.array(v.string()),
    reliesOn: pollQuestionReliesOn,
  }).index("by_poll_id", ["pollId"]),
  pollResponse: defineTable({
    pollId: v.id("poll"),
    userId: v.id("users"),
    pollQuestionId: v.id("pollQuestion"),
    response: v.union(v.array(v.string()), v.string()),
  })
    .index("by_poll_id_and_user_id", ["pollId", "userId"])
    .index("by_poll_question_id", ["pollQuestionId"])
    .index("by_user", ["userId"]),
});
