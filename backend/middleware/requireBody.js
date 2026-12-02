/** Checks if the request body contains the required fields */
export default function requireBody(fields) {
  return (req, res, next) => {
    if (!req.body) return res.status(400).send("Request body is required.");

    // A field is missing if absent, empty, or whitespace-only
    const missing = fields.filter((field) => {
      const value = req.body[field];
      if (typeof value === "string") return value.trim() === "";
      return value === undefined || value === null;
    });
    if (missing.length > 0)
      return res.status(400).send(`Missing fields: ${missing.join(", ")}`);

    next();
  };
}
