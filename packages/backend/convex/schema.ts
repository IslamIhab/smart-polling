import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
	...authTables,
	poll: defineTable({
		title: v.string(),
		description: v.string(),
		createdBy: v.id("users"),
	}),
	pollQuestion: defineTable({
		pollId: v.id("poll"),
		type: v.union(
			v.literal("single-choice"),
			v.literal("multiple-choice"),
			v.literal("text"),
		),
		question: v.string(),
		options: v.array(v.string()),
		reliesOn: v.object({
			questionId: v.id("pollQuestion"),
			condition: v.string(),
		}),
	}),
	pollResponse: defineTable({
		pollQuestionId: v.id("pollQuestion"),
		response: v.string(),
	}),
});
