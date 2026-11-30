import test from "node:test";
import assert from "node:assert/strict";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { useFormatters } from "./formatting";

const MIDNIGHT_UTC = "2026-12-24T23:30:00.000Z";

function FormattedTime() {
  const { formatDate } = useFormatters();
  return createElement(
    "span",
    null,
    formatDate(MIDNIGHT_UTC, { dateStyle: undefined, timeStyle: "short" }),
  );
}

function renderIn(timeZone: string) {
  const providerProps = {
    locale: "en-GB",
    messages: {},
    timeZone,
  } as ComponentProps<typeof NextIntlClientProvider>;
  return renderToStaticMarkup(
    createElement(
      NextIntlClientProvider,
      providerProps,
      createElement(FormattedTime),
    ),
  );
}

test("formats dates in the app time zone, not the process one", () => {
  assert.equal(renderIn("Europe/Budapest"), "<span>00:30</span>");
  assert.equal(renderIn("UTC"), "<span>23:30</span>");
});
