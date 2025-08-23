import { Anonymous } from "@convex-dev/auth/providers/Anonymous";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";
import { getCurrentUser } from "./users";

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [Password, Anonymous],
  callbacks: {
    createOrUpdateUser: async (ctx, args) => {
      if (args.existingUserId) return args.existingUserId;

      const anonymousUser = await getCurrentUser(ctx);
      if (anonymousUser) {
        await ctx.db.patch(anonymousUser._id, { ...args.profile, isAnonymous: false });
        return anonymousUser._id;
      }

      return ctx.db.insert("users", { ...args.profile });
    },
  },
});
