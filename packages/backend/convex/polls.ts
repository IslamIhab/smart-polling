import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { pollQuestionType } from "./schema";
import { getCurrentUser } from "./users";

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    visibility: v.union(v.literal("public"), v.literal("private")),
    isAnonymousAllowed: v.boolean(),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
    questions: v.array(
      v.object({
        type: pollQuestionType,
        question: v.string(),
        options: v.optional(v.array(v.string())),
        reliesOn: v.optional(
          v.object({
            questionIndex: v.number(),
            condition: v.string(),
          }),
        ),
      }),
    ),
  },

  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) throw new Error("User not found");

    const poll = await ctx.db.insert("poll", {
      title: args.title,
      description: args.description,
      visibility: args.visibility,
      isAnonymousAllowed: args.isAnonymousAllowed,
      createdBy: user._id,
    });

    const remainingQuestions = args.questions;

    const questionIds: Id<"pollQuestion">[] = [];

    while (remainingQuestions.length > 0) {
      const question = remainingQuestions.shift();
      if (!question) break;

      const dependsOnQuestion = question.reliesOn?.questionIndex ? questionIds[question.reliesOn.questionIndex] : null;

      const questionId = await ctx.db.insert("pollQuestion", {
        pollId: poll,
        order: questionIds.length,
        type: question.type,
        question: question.question,
        options: question.options ?? [],
        reliesOn: dependsOnQuestion
          ? {
              questionId: dependsOnQuestion,
              condition: question.reliesOn?.condition ?? "",
            }
          : undefined,
      });
      questionIds.push(questionId);
    }

    return poll;
  },
});

export const get = query({
  args: {
    pollId: v.id("poll"),
  },
  handler: async (ctx, args) => {
    const poll = await ctx.db.get(args.pollId);

    if (!poll) return null;

    const questions = await ctx.db
      .query("pollQuestion")
      .withIndex("by_poll_id", (q) => q.eq("pollId", args.pollId))
      .collect();

    return { ...poll, questions };
  },
});

export const respondToQuestion = mutation({
  args: {
    pollId: v.id("poll"),
    pollQuestionId: v.id("pollQuestion"),
    response: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) throw new Error("User not found");

    const poll = await ctx.db.get(args.pollId);
    if (!poll) throw new Error("Poll not found");
    if (poll.startDate && poll.startDate > Date.now()) throw new Error("Poll has not started yet");
    if (poll.endDate && poll.endDate < Date.now()) throw new Error("Poll has ended");

    await ctx.db.insert("pollResponse", { ...args, userId: user._id });
  },
});

export const submitResponse = mutation({
  args: {
    pollId: v.id("poll"),
    responses: v.array(
      v.object({
        pollQuestionId: v.id("pollQuestion"),
        response: v.union(v.array(v.string()), v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) throw new Error("User not found");

    const poll = await ctx.db.get(args.pollId);
    if (!poll) throw new Error("Poll not found");
    if (poll.startDate && poll.startDate > Date.now()) throw new Error("Poll has not started yet");
    if (poll.endDate && poll.endDate < Date.now()) throw new Error("Poll has ended");

    await Promise.all(
      args.responses.map((response) =>
        ctx.db.insert("pollResponse", {
          ...response,
          userId: user._id,
          pollId: args.pollId,
        }),
      ),
    );
  },
});

export const getResponses = query({
  args: {
    pollId: v.id("poll"),
  },
  handler: async (ctx, args) => {
    const responses = await ctx.db
      .query("pollResponse")
      .withIndex("by_poll_id_and_user_id", (q) => q.eq("pollId", args.pollId))
      .collect();
    return responses;
  },
});

export const getPublicPolls = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const polls = await ctx.db
      .query("poll")
      .withIndex("by_visibility", (q) => q.eq("visibility", "public"))
      .paginate(args.paginationOpts);
    return polls;
  },
});
