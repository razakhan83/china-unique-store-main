import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import { cookies } from "next/headers";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { isAdminEmail, normalizeEmail } from "@/lib/admin";
import mongooseConnect from "@/lib/mongooseConnect";
import { getSignInClaimFilter, GUEST_ORDERS_COOKIE, parseGuestOrderIds } from "@/lib/orderOwnership";
import { ALL_PERMISSIONS, resolveStaffPermissions } from "@/lib/permissions";
import User from "@/models/User";

// Moves guest orders into the account when this browser placed them with the email
// Google has just verified. A failure here must never block the sign-in itself.
async function claimGuestOrdersOnSignIn(email) {
  try {
    const cookieStore = await cookies();
    const orderIds = parseGuestOrderIds(cookieStore.get(GUEST_ORDERS_COOKIE)?.value);
    if (orderIds.length === 0) return;

    const Order = (await import("@/models/Order")).default;
    await Order.updateMany(getSignInClaimFilter(email, orderIds), { $set: { isGuestOrder: false } });
  } catch (error) {
    console.error("Error claiming guest orders on sign-in:", error);
  }
}

/** @type {import("next-auth").NextAuthOptions} */
export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (
          credentials?.email &&
          credentials?.password &&
          isAdminEmail(credentials.email)
        ) {
          const passwordHash = process.env.ADMIN_PASSWORD_HASH;
          if (!passwordHash) {
            console.error("ADMIN_PASSWORD_HASH environment variable is not configured. Authentication rejected.");
            return null;
          }
          const isValid = await bcrypt.compare(credentials.password, passwordHash);
          if (isValid) {
            return { id: "1", name: "Raza Admin", email: normalizeEmail(credentials.email) };
          }
        }
        return null;
      }
    })
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account.provider === "google") {
        try {
          await mongooseConnect();
          const normalizedEmail = normalizeEmail(user.email);
          
          const existingUser = await User.findOne({ email: normalizedEmail });
          
          if (existingUser && existingUser.disabled) {
            return false; // Prevent sign in
          }

          const dbUser = await User.findOneAndUpdate(
            { email: normalizedEmail },
            { 
              name: user.name, 
              image: user.image,
              email: normalizedEmail
            },
            { upsert: true, new: true }
          ).lean();

          await claimGuestOrdersOnSignIn(normalizedEmail);

          if (!existingUser) {
            // New User Signup - Create Notification
            const Notification = (await import('@/models/Notification')).default;
            await Notification.create({
              type: 'user',
              message: `New user ${user.name} just signed up`,
              link: `/admin/users?id=${dbUser._id}`, // Deep link with ID
              metadata: {
                userName: user.name,
                userId: dbUser._id.toString(),
              }
            });
          }

          return true;
        } catch (error) {
          console.error("Error saving user profile:", error);
          return true; // Still allow sign in even if profile save fails
        }
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      const email = user?.email || token?.email;

      if (email) {
        token.email = normalizeEmail(email);

        // Check env-configured admins first
        let isAdmin = isAdminEmail(email);
        
        // Also check dynamically managed admin emails stored in DB
        let permissions = isAdmin ? ALL_PERMISSIONS : [];
        if (!isAdmin) {
          try {
            await mongooseConnect();
            const Settings = (await import('@/models/Settings')).default;
            const settings = await Settings.findOne({ singletonKey: 'site-settings' }).select('adminEmails staffMembers').lean();
            const member = settings?.staffMembers?.find((m) => normalizeEmail(m.email) === token.email);
            if (member || settings?.adminEmails?.includes(token.email)) {
              const granted = resolveStaffPermissions(member);
              isAdmin = granted !== null;
              permissions = granted || [];
            }
          } catch (err) {
            console.error('DB admin check failed:', err);
          }
        }

        token.isAdmin = isAdmin;
        token.permissions = permissions;
        token.isDemo = false;

        try {
          // We only need to check DB if it's not the initial sign in (where user is provided)
          // or if we want to enforce "immediate" logout on every request/refresh
          await mongooseConnect();
          const dbUser = await User.findOne({ email: token.email }).select('disabled forceLogoutAt').lean();
          
          if (dbUser) {
            // 1. Check if user is disabled
            if (dbUser.disabled) {
              return null; // This invalidates the JWT
            }

            // 2. Check if session was forced to logout
            if (dbUser.forceLogoutAt && token.iat) {
              const forceLogoutTime = new Date(dbUser.forceLogoutAt).getTime();
              const tokenIssuedAt = token.iat * 1000;
              
              if (tokenIssuedAt < forceLogoutTime) {
                return null;
              }
            }
          }
        } catch (error) {
          console.error("Auth DB Check Error:", error);
        }
      }
      
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        session.user.email = normalizeEmail(session.user.email || token?.email);
        // @ts-ignore - isAdmin is custom
        session.user.isAdmin = Boolean(token?.isAdmin);
        // @ts-ignore - permissions is custom
        session.user.permissions = token?.permissions || [];
        // @ts-ignore - isDemo is custom
        session.user.isDemo = false;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
};
