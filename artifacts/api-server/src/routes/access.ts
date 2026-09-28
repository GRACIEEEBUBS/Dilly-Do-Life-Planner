import { clerkClient, getAuth } from "@clerk/express";
import { Router } from "express";

const router = Router();
const DEVELOPER_EMAIL = "gracevthompson13@gmail.com";

router.get("/access/developer", async (req, res) => {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Sign-in required" });
    return;
  }

  try {
    // Never trust an email supplied by the device. Look up the authenticated
    // Clerk user and require Clerk to have verified the matching address.
    const user = await clerkClient.users.getUser(userId);
    const granted = user.emailAddresses.some(
      address => address.emailAddress.toLowerCase() === DEVELOPER_EMAIL &&
        address.verification?.status === "verified",
    );
    res.setHeader("Cache-Control", "no-store");
    res.json({ granted });
  } catch {
    res.status(503).json({ error: "Account access could not be verified" });
  }
});

export default router;