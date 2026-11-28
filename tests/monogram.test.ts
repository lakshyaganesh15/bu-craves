import { describe, expect, it } from "vitest";
import { monogram } from "@/lib/monogram";

describe("restaurant monogram", () => {
  it("uses two initials and is stable per name", () => {
    expect(monogram("Muradabadi Biryani").letters).toBe("MB");
    expect(monogram("Grill").letters).toBe("GR");
    expect(monogram("Red Bucket")).toEqual(monogram("Red Bucket"));
  });
  it("gives different restaurants different looks most of the time", () => {
    const names = ["Muradabadi Biryani", "Red Bucket", "Biryani King", "Ravi Biryani King", "Behrouz", "Thalaiva Biryani", "Grill"];
    expect(new Set(names.map((n) => monogram(n).from + monogram(n).to)).size).toBeGreaterThanOrEqual(4);
  });
});
