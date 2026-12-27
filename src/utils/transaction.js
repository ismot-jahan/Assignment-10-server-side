import mongoose from "mongoose";

let cachedSupport = null;

/**
 * Whether the connected MongoDB supports multi-document transactions
 * (replica set member or mongos). Standalone local mongod does not.
 */
export async function transactionsSupported() {
  if (cachedSupport !== null && mongoose.connection.readyState === 1) {
    return cachedSupport;
  }
  try {
    const hello = await mongoose.connection.db.admin().hello();
    cachedSupport = Boolean(hello?.setName || hello?.msg === "isdbgrid");
  } catch {
    cachedSupport = false;
  }
  return cachedSupport;
}

/**
 * Run fn(session) inside a transaction when the deployment supports it,
 * otherwise run fn(null) sequentially. Callers must rely on individually
 * atomic operations (e.g. conditional findOneAndUpdate) for the invariants
 * that matter, so both paths stay correct.
 */
export async function withTransaction(fn) {
  if (!(await transactionsSupported())) {
    return fn(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    const msg = err?.message || "";
    if (/Transaction numbers are only allowed|replica set|not supported/i.test(msg)) {
      return fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}
