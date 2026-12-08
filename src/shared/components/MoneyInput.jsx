import React from "react";

/**
 * Campo monetario: agrega separadores visuales sin cambiar el valor numérico
 * que recibe el formulario ni la estructura del evento original.
 */
export default function MoneyInput({ value, onChange, currency = "COP", ...props }) {
  const raw = value === null || value === undefined ? "" : String(value);
  const groupMark = currency === "USD" ? "," : ".";
  const decimalMark = currency === "USD" ? "." : ",";

  const normalizeInput = (text) => {
    let input = String(text ?? "").replace(/[^\d.,-]/g, "");
    const negative = input.startsWith("-");
    input = input.replace(/-/g, "");

    let integer = "";
    let fraction = "";
    let hasDecimal = false;

    if (currency === "USD") {
      input = input.replace(/,/g, "");
      const index = input.indexOf(".");
      hasDecimal = index >= 0;
      integer = hasDecimal ? input.slice(0, index) : input;
      fraction = hasDecimal ? input.slice(index + 1).replace(/\./g, "") : "";
    } else {
      input = input.replace(/\./g, "");
      const index = input.indexOf(",");
      hasDecimal = index >= 0;
      integer = hasDecimal ? input.slice(0, index) : input;
      fraction = hasDecimal ? input.slice(index + 1).replace(/,/g, "") : "";
    }

    return (negative ? "-" : "") + integer + (hasDecimal ? "." + fraction : "");
  };

  const format = (numberText) => {
    if (numberText === "" || numberText === "-") return numberText;
    const negative = numberText.startsWith("-");
    const unsigned = negative ? numberText.slice(1) : numberText;
    const parts = unsigned.split(".");
    const integer = parts[0] || "0";
    const fraction = parts.length > 1 ? parts.slice(1).join("") : undefined;
    const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, groupMark);
    return (negative ? "-" : "") + grouped + (fraction !== undefined ? decimalMark + fraction : "");
  };

  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      value={format(raw)}
      onChange={(event) => {
        const numericValue = normalizeInput(event.target.value);
        onChange?.({ ...event, target: { name: event.target.name, id: event.target.id, value: numericValue } });
      }}
    />
  );
}
