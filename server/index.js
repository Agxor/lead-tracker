require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const TYPES = ["client", "sponsor", "partner"];
const STATUSES = ["New", "Contacted", "Closed"];
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lead-tracker";

// Lead schema: one document per lead in the "leads" collection
const leadSchema = new mongoose.Schema(
  {
    deviceId: { type: String, required: true, index: true }, // which device owns this lead
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: TYPES, required: true },
    status: { type: String, enum: STATUSES, default: "New" },
    contact: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);
// Send Mongo's _id to the frontend as "id" so the React app needs no changes
leadSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.deviceId;
    return ret;
  },
});
const Lead = mongoose.model("Lead", leadSchema);

const app = express();
// In production set CLIENT_ORIGIN to your frontend URL (comma-separate several). Unset = allow all (fine for local dev).
const origins = (process.env.CLIENT_ORIGIN || "").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : undefined));
app.get("/health", (_req, res) => res.json({ ok: true }));
app.use(express.json());

// Validate the body of POST/PUT requests
function validate(body) {
  const name = (body.name || "").trim();
  if (!name) return { error: "Name is required." };
  if (!TYPES.includes(body.type)) return { error: `Type must be one of: ${TYPES.join(", ")}.` };
  if (!STATUSES.includes(body.status)) return { error: `Status must be one of: ${STATUSES.join(", ")}.` };
  return { value: { name, type: body.type, status: body.status, contact: (body.contact || "").trim(), notes: (body.notes || "").trim() } };
}

// Every /api request must carry an X-Device-Id header; it is used to scope all data to that device
app.use("/api", (req, res, next) => {
  const id = req.get("X-Device-Id");
  if (!id || !/^[A-Za-z0-9-]{16,64}$/.test(id)) {
    return res.status(400).json({ error: "Missing or invalid device id." });
  }
  req.deviceId = id;
  next();
});

const badId = (req, res) =>
  !mongoose.isValidObjectId(req.params.id) && res.status(404).json({ error: "Lead not found." });

// Wrap async handlers so errors reach the error handler below
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// READ (with optional ?status= and ?type= filters)
app.get("/api/leads", wrap(async (req, res) => {
  const filter = { deviceId: req.deviceId };
  if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (TYPES.includes(req.query.type)) filter.type = req.query.type;
  res.json(await Lead.find(filter).sort({ createdAt: -1 }));
}));

// CREATE
app.post("/api/leads", wrap(async (req, res) => {
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  res.status(201).json(await Lead.create({ ...value, deviceId: req.deviceId }));
}));

// UPDATE
app.put("/api/leads/:id", wrap(async (req, res) => {
  if (badId(req, res)) return;
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  const lead = await Lead.findOneAndUpdate({ _id: req.params.id, deviceId: req.deviceId }, value, { new: true, runValidators: true });
  if (!lead) return res.status(404).json({ error: "Lead not found." });
  res.json(lead);
}));

// DELETE
app.delete("/api/leads/:id", wrap(async (req, res) => {
  if (badId(req, res)) return;
  const lead = await Lead.findOneAndDelete({ _id: req.params.id, deviceId: req.deviceId });
  if (!lead) return res.status(404).json({ error: "Lead not found." });
  res.status(204).end();
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error." });
});

// Connect to MongoDB first, then start accepting requests
const PORT = process.env.PORT || 4000;
mongoose
  .connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("Could not connect to MongoDB:", err.message);
    const safe = MONGODB_URI.replace(/(:\/\/[^:]+:)[^@]*@/, "$1****@");
    console.error(`Tried: ${safe}\nCheck your MONGODB_URI and your Atlas Network Access list.`);
    process.exit(1);
  });