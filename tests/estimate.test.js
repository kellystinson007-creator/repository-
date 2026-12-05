import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateMeasurement,
  createEstimateLine,
  includedSubtotalCents,
  lineAmount,
} from "../src/estimate.js";

test("calculates wall area from length and height", () => {
  assert.deepEqual(
    calculateMeasurement("wall_area", { wallLength: "12", wallHeight: "2" }),
    {
      type: "wall_area",
      quantity: 24,
      unit: "sq ft",
      calculation: "12 ft × 2 ft",
    },
  );
});

test("supports floor, linear, and counted measurements", () => {
  assert.equal(
    calculateMeasurement("floor_area", { floorLength: "12", floorWidth: "10" }).quantity,
    120,
  );
  assert.equal(
    calculateMeasurement("linear", { linearLength: "8.5" }).unit,
    "lin ft",
  );
  assert.equal(
    calculateMeasurement("count", { count: "3" }).unit,
    "ea",
  );
});

test("rejects missing, zero, negative, and unsupported measurements", () => {
  assert.throws(() => calculateMeasurement("wall_area", { wallLength: "12", wallHeight: "" }));
  assert.throws(() => calculateMeasurement("linear", { linearLength: "0" }));
  assert.throws(() => calculateMeasurement("count", { count: "-2" }));
  assert.throws(() => calculateMeasurement("count", { count: "1.5" }));
  assert.throws(() => calculateMeasurement("cubic", {}));
});

test("creates a trimmed line and rounds quantity and price to cents", () => {
  const line = createEstimateLine({
    room: "  Kitchen ",
    description: " Drywall removal ",
    type: "wall_area",
    measurements: { wallLength: "3.333", wallHeight: "1" },
    rate: "2.50",
  });

  assert.equal(line.room, "Kitchen");
  assert.equal(line.description, "Drywall removal");
  assert.equal(line.quantity, 3.33);
  assert.equal(line.rate, 2.5);
  assert.equal(lineAmount(line), 833);
});

test("requires room and work item and rejects invalid rates", () => {
  const base = {
    room: "Kitchen",
    description: "Drywall removal",
    type: "count",
    measurements: { count: "1" },
  };
  assert.throws(() => createEstimateLine({ ...base, room: "" }));
  assert.throws(() => createEstimateLine({ ...base, description: " " }));
  assert.throws(() => createEstimateLine({ ...base, rate: "-1" }));
});

test("subtotal includes only selected lines and sums rounded line amounts", () => {
  const included = createEstimateLine({
    room: "Kitchen",
    description: "Drywall removal",
    type: "wall_area",
    measurements: { wallLength: "12", wallHeight: "2" },
    rate: "2.50",
  });
  const excluded = {
    ...createEstimateLine({
      room: "Hall",
      description: "Air mover",
      type: "count",
      measurements: { count: "2" },
      rate: "35",
    }),
    included: false,
  };

  assert.equal(includedSubtotalCents([included, excluded]), 6000);
});
