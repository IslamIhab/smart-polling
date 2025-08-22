import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { pollQuestionReliesOn, pollQuestionType } from "./schema";
import { getCurrentUser } from "./users";

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
    questions: v.array(
      v.object({
        type: pollQuestionType,
        question: v.string(),
        options: v.optional(v.array(v.string())),
        reliesOn: pollQuestionReliesOn,
      }),
    ),
  },

  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (!user) throw new Error("User not found");

    const poll = await ctx.db.insert("poll", {
      title: args.title,
      description: args.description,
      createdBy: user._id,
    });

    await Promise.all(
      args.questions.map((question, index) =>
        ctx.db.insert("pollQuestion", {
          pollId: poll,
          order: index,
          type: question.type,
          question: question.question,
          options: question.options ?? [],
          reliesOn: question.reliesOn,
        }),
      ),
    );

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

    await ctx.db.insert("pollResponse", { ...args, userId: user._id, submitted: false });
  },
});

export const submitResponse = mutation({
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

    const responses = await ctx.db
      .query("pollResponse")
      .withIndex("by_poll_id_and_user_id", (q) => q.eq("pollId", args.pollId).eq("userId", user._id))
      .collect();

    await Promise.all(responses.map((response) => ctx.db.patch(response._id, { submitted: true })));
  },
});

export const getResponses = query({
  args: {
    pollId: v.id("poll"),
  },
  handler: async (ctx, args) => {
    const responses = await ctx.db
      .query("pollResponse")
      .withIndex("by_poll_id_and_submitted", (q) => q.eq("pollId", args.pollId).eq("submitted", true))
      .collect();
    return responses;
  },
});
