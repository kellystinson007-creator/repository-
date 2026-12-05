import {
  calculateMeasurement,
  createEstimateLine,
  includedSubtotalCents,
  lineAmount,
} from "./estimate.js";

const form = document.querySelector("#item-form");
const measurementType = document.querySelector("#measurement-type");
const measurementGroups = [...document.querySelectorAll(".measurement-group")];
const preview = document.querySelector("#quantity-preview");
const amountPreview = document.querySelector("#amount-preview");
const linesBody = document.querySelector("#estimate-lines");
const emptyState = document.querySelector("#empty-state");
const tableWrap = document.querySelector("#table-wrap");
const itemCount = document.querySelector("#item-count");
const subtotal = document.querySelector("#subtotal");
const lines = [];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const quantityNumber = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formMeasurements() {
  return {
    wallLength: document.querySelector("#wall-length").value,
    wallHeight: document.querySelector("#wall-height").value,
    floorLength: document.querySelector("#floor-length").value,
    floorWidth: document.querySelector("#floor-width").value,
    linearLength: document.querySelector("#linear-length").value,
    count: document.querySelector("#count-quantity").value,
  };
}

function updateMeasurementFields() {
  for (const group of measurementGroups) {
    const active = group.dataset.measurement === measurementType.value;
    group.hidden = !active;
    for (const input of group.querySelectorAll("input")) {
      input.disabled = !active;
      input.required = active;
    }
  }
  updatePreview();
}

function updatePreview() {
  const activeGroup = measurementGroups.find(
    (group) => group.dataset.measurement === measurementType.value,
  );
  const fields = [...activeGroup.querySelectorAll("input")];
  if (fields.some((field) => field.value === "")) {
    preview.textContent = "Enter measurements to preview";
    amountPreview.textContent = "";
    return;
  }

  const invalidField = fields.find((field) => !field.validity.valid);
  if (invalidField) {
    preview.textContent = invalidField.validationMessage;
    amountPreview.textContent = "";
    return;
  }

  const measurement = calculateMeasurement(measurementType.value, formMeasurements());
  preview.textContent = `${quantityNumber.format(measurement.quantity)} ${measurement.unit} · ${measurement.calculation}`;
  const rate = document.querySelector("#unit-rate").value;
  if (rate === "" || !Number.isFinite(Number(rate)) || Number(rate) < 0) {
    amountPreview.textContent = "";
    return;
  }
  const previewLine = { ...measurement, rate: Number(rate) };
  amountPreview.textContent = `Estimated line amount ${currency.format(lineAmount(previewLine) / 100)}`;
}

function formatAmount(cents) {
  return currency.format(cents / 100);
}

function renderLines() {
  linesBody.replaceChildren();
  emptyState.hidden = lines.length > 0;
  tableWrap.hidden = lines.length === 0;
  itemCount.textContent = String(lines.length);
  subtotal.textContent = formatAmount(includedSubtotalCents(lines));

  lines.forEach((line, index) => {
    const row = document.createElement("tr");
    if (!line.included) {
      row.classList.add("excluded-line");
    }

    const includeCell = document.createElement("td");
    includeCell.className = "include-cell";
    const include = document.createElement("input");
    include.type = "checkbox";
    include.checked = line.included;
    include.setAttribute("aria-label", `Include ${line.description} in subtotal`);
    include.addEventListener("change", () => {
      line.included = include.checked;
      renderLines();
    });
    includeCell.append(include);
    row.append(includeCell);

    const workCell = document.createElement("td");
    workCell.className = "work-cell";
    const work = document.createElement("strong");
    work.textContent = line.description;
    const room = document.createElement("span");
    room.textContent = line.room;
    workCell.append(work, room);
    if (!line.included) {
      const excluded = document.createElement("span");
      excluded.className = "excluded-label";
      excluded.textContent = "Excluded from subtotal";
      workCell.append(excluded);
    }
    row.append(workCell);

    const calculation = document.createElement("td");
    calculation.className = "calculation-cell";
    calculation.textContent = line.calculation;
    row.append(calculation);

    const quantity = document.createElement("td");
    quantity.className = "numeric";
    quantity.textContent = `${quantityNumber.format(line.quantity)} ${line.unit}`;
    row.append(quantity);

    const rateCell = document.createElement("td");
    rateCell.className = "numeric rate-cell";
    const rate = document.createElement("input");
    rate.type = "number";
    rate.min = "0";
    rate.step = "0.01";
    rate.value = line.rate.toFixed(2);
    rate.setAttribute("aria-label", `Unit rate for ${line.description}`);
    rateCell.dataset.rate = currency.format(line.rate);
    rate.addEventListener("change", () => {
      const newRate = Number(rate.value);
      if (!Number.isFinite(newRate) || newRate < 0) {
        rate.setCustomValidity("Enter a unit rate of zero or greater.");
        rate.reportValidity();
        rate.value = line.rate.toFixed(2);
        return;
      }
      rate.setCustomValidity("");
      line.rate = Math.round((newRate + Number.EPSILON) * 100) / 100;
      renderLines();
    });
    rateCell.append(rate);
    row.append(rateCell);

    const amount = document.createElement("td");
    amount.className = "numeric amount-cell";
    amount.textContent = formatAmount(lineAmount(line));
    row.append(amount);

    const action = document.createElement("td");
    action.className = "action-cell";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${line.description} from estimate`);
    remove.addEventListener("click", () => {
      lines.splice(index, 1);
      renderLines();
    });
    action.append(remove);
    row.append(action);

    linesBody.append(row);
  });
}

measurementType.addEventListener("change", updateMeasurementFields);
for (const input of form.querySelectorAll("input")) {
  input.addEventListener("input", updatePreview);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }

  try {
    lines.push(
      createEstimateLine({
        room: document.querySelector("#room").value,
        description: document.querySelector("#description").value,
        type: measurementType.value,
        measurements: formMeasurements(),
        rate: document.querySelector("#unit-rate").value,
      }),
    );
    renderLines();
    document.querySelector("#room").focus();
  } catch (error) {
    window.alert(error.message);
  }
});

for (const button of document.querySelectorAll("#print-estimate, #print-estimate-secondary")) {
  button.addEventListener("click", () => window.print());
}

updateMeasurementFields();
renderLines();
