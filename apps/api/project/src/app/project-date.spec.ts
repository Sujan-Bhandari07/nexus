import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { parseProjectDeadline } from "./project-date";

describe("parseProjectDeadline", () => {
  it("preserves the clock time from a datetime-local value", () => {
    const deadline = parseProjectDeadline("2027-01-02T11:11");

    expect(deadline.toISOString()).toBe("2027-01-02T11:11:00.000Z");
  });

  it("accepts a valid zoned ISO DateTime", () => {
    const deadline = parseProjectDeadline("2027-01-02T11:11:00+05:45");

    expect(deadline.toISOString()).toBe("2027-01-02T05:26:00.000Z");
  });

  it.each([undefined, null, "", "2027-02-30T11:11", "2027-01-02T25:11"])(
    "rejects missing or invalid values: %s",
    (value) => {
      expect(() => parseProjectDeadline(value)).toThrow(BadRequestException);
    },
  );
});
