const MEASUREMENT_CONFIG = {
  wall_area: {
    unit: "sq ft",
    fields: ["wallLength", "wallHeight"],
    formula: (values) => values.wallLength * values.wallHeight,
    describe: (values) => `${formatNumber(values.wallLength)} ft × ${formatNumber(values.wallHeight)} ft`,
  },
  floor_area: {
    unit: "sq ft",
    fields: ["floorLength", "floorWidth"],
    formula: (values) => values.floorLength * values.floorWidth,
    describe: (values) => `${formatNumber(values.floorLength)} ft × ${formatNumber(values.floorWidth)} ft`,
  },
  linear: {
    unit: "lin ft",
    fields: ["linearLength"],
    formula: (values) => values.linearLength,
    describe: (values) => `${formatNumber(values.linearLength)} ft`,
  },
  count: {
    unit: "ea",
    fields: ["count"],
    formula: (values) => values.count,
    describe: (values) => `${formatNumber(values.count)} each`,
  },
};

function readPositiveNumber(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    throw new Error(`${label} must be a number greater than zero.`);
  }
  return number;
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function calculateMeasurement(type, values) {
  const config = MEASUREMENT_CONFIG[type];
  if (!config) {
    throw new Error("Choose a supported measurement type.");
  }

  const measurements = {};
  for (const field of config.fields) {
    measurements[field] = readPositiveNumber(values[field], "Measurement");
  }
  if (type === "count" && !Number.isInteger(measurements.count)) {
    throw new Error("Item count must be a whole number.");
  }

  const quantity = Math.round((config.formula(measurements) + Number.EPSILON) * 100) / 100;
  return {
    type,
    quantity,
    unit: config.unit,
    calculation: config.describe(measurements),
  };
}

export function createEstimateLine({ room, description, type, measurements, rate }) {
  const cleanRoom = String(room ?? "").trim();
  const cleanDescription = String(description ?? "").trim();
  if (!cleanRoom) {
    throw new Error("Enter a room or area.");
  }
  if (!cleanDescription) {
    throw new Error("Enter a work item.");
  }

  const measurement = calculateMeasurement(type, measurements);
  const unitRate = Number(rate);
  if (!Number.isFinite(unitRate) || unitRate < 0) {
    throw new Error("Unit rate must be zero or greater.");
  }

  return {
    room: cleanRoom,
    description: cleanDescription,
    ...measurement,
    rate: Math.round((unitRate + Number.EPSILON) * 100) / 100,
    included: true,
  };
}

export function lineAmount(line) {
  const quantityHundredths = Math.round(line.quantity * 100);
  const rateCents = Math.round(line.rate * 100);
  return Math.round((quantityHundredths * rateCents) / 100);
}

export function includedSubtotalCents(lines) {
  return lines.reduce(
    (total, line) => total + (line.included ? lineAmount(line) : 0),
    0,
  );
}
