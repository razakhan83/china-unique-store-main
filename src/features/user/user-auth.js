import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import { cookies } from "next/headers";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { isAdminEmail, normalizeEmail } from "@/features/user/user-admin-emails";
import mongooseConnect from "@/lib/mongooseConnect";
import { getSignInClaimFilter, GUEST_ORDERS_COOKIE, parseGuestOrderIds } from "@/features/order/order-ownership";
import { ALL_PERMISSIONS, resolveStaffPermissions } from "@/features/user/user-permissions";
import User from "@/models/User";

/** What a signed-in email may do: env-configured admins first, then staff saved in the database. */
async function getAdminAccess(email) {
  if (isAdminEmail(email)) return { isAdmin: true, permissions: ALL_PERMISSIONS };

  try {
    await mongooseConnect();
    const Settings = (await import('@/models/Settings')).default;
    const settings = await Settings.findOne({ singletonKey: 'site-settings' }).select('adminEmails staffMembers').lean();
    const member = settings?.staffMembers?.find((m) => normalizeEmail(m.email) === email);
    if (member || settings?.adminEmails?.includes(email)) {
      const granted = resolveStaffPermissions(member);
      return { isAdmin: granted !== null, permissions: granted || [] };
    }
  } catch (err) {
    console.error('DB admin check failed:', err);
  }
  return { isAdmin: false, permissions: [] };
}

/** True when the account was disabled, or signed out everywhere after this token was issued. */
async function isSessionRevoked(email, issuedAt) {
  try {
    await mongooseConnect();
    const dbUser = await User.findOne({ email }).select('disabled forceLogoutAt').lean();
    if (!dbUser) return false;
    if (dbUser.disabled) return true;
    return Boolean(dbUser.forceLogoutAt && issuedAt) && issuedAt * 1000 < new Date(dbUser.forceLogoutAt).getTime();
  } catch (error) {
    console.error("Auth DB Check Error:", error);
    return false;
  }
}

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

        // Both checks read the database on every request, so they run together.
        const [access, revoked] = await Promise.all([
          getAdminAccess(token.email),
          isSessionRevoked(token.email, token.iat),
        ]);
        if (revoked) return null; // This invalidates the JWT

        token.isAdmin = access.isAdmin;
        token.permissions = access.permissions;
        token.isDemo = false;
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
