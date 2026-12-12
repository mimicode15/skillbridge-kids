import { defineSchema, defineTable } from "convex/server";
import { roomFields } from "./model";

export default defineSchema({
  rooms: defineTable(roomFields).index("by_code", ["code"]),
});
