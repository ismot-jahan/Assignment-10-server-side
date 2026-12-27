import { createHttpError } from "../utils/apiResponse.js";

export function verifyRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(createHttpError(401, "Authentication required", "UNAUTHORIZED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(createHttpError(403, "Insufficient permissions for this action", "FORBIDDEN"));
    }
    return next();
  };
}

export const verifyUser = verifyRole("user");
export const verifyOperator = verifyRole("operator");
export const verifyAdmin = verifyRole("admin");

export function verifyOperatorVerified(req, res, next) {
  if (!req.user) {
    return next(createHttpError(401, "Authentication required", "UNAUTHORIZED"));
  }
  if (req.user.role !== "operator") {
    return next(createHttpError(403, "Operator role required", "FORBIDDEN"));
  }
  if (!req.user.isVerified) {
    return next(
      createHttpError(
        403,
        "Your operator account is pending admin verification",
        "OPERATOR_NOT_VERIFIED"
      )
    );
  }
  return next();
}
