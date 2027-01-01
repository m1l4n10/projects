import test from "node:test";
import assert from "node:assert/strict";
import { parseVolumePercent } from "../src/lib/volume";

test("volume accepts whole percentages within the inclusive range", () => {
  for (const [input, expected] of [["0", 0], ["75", .75], ["100", 1]] as const) {
    assert.equal(parseVolumePercent(input), expected);
  }
  for (const input of ["", "-1", "101", "1.5", "abc", " 75", "1000"]) {
    assert.equal(parseVolumePercent(input), undefined);
  }
});
