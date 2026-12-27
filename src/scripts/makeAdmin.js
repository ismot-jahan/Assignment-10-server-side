import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../modules/user/user.model.js";

const email = (process.argv[2] || "").toLowerCase().trim();
if (!email) {
  console.error("Usage: node src/scripts/makeAdmin.js <user-email>");
  process.exit(1);
}

async function run() {
  await connectDB();
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role: "admin", isVerified: true } },
    { new: true }
  );
  if (!user) {
    console.error(`No user found with email: ${email}. Register via BetterAuth first.`);
    process.exit(1);
  }
  console.log(`Promoted ${user.email} to admin.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
