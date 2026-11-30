import { type FormEvent, type Ref, useId } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { formatLotNumber } from "@/lib/lot-number";

export interface BidStubValues {
  amount: string;
  denominations: Record<string, string>;
  isAnonymous: boolean;
  profileId: string;
}

export interface BidStubCurrencyOption {
  id: string;
  name: string;
  symbol: string;
}

export interface BidStubDenomination {
  key: string;
  label: string;
}

export interface BidStubProps {
  serial: string;
  lotNumber: number | null;
  minimumInput: string;
  minimumLabel: string;
  unit: string;
  step: string;
  currencyOptions: BidStubCurrencyOption[];
  selectedProfileId: string;
  denominations: BidStubDenomination[];
  allowAnonymous: boolean;
  values: BidStubValues;
  onValuesChange: (patch: Partial<BidStubValues>) => void;
  error: string | null;
  isSubmitting: boolean;
  isLocked: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

interface BidStubViewProps extends BidStubProps {
  torn?: boolean;
  stubRef?: Ref<HTMLDivElement>;
  fieldRef?: Ref<HTMLInputElement>;
}

interface FieldIds {
  field: string;
  error: string;
  hint: string;
}

function StubHead({
  serial,
  lotNumber,
}: Pick<BidStubProps, "serial" | "lotNumber">) {
  const t = useTranslations("item.bid");
  return (
    <p className="bid-stub-head">
      <span className="bid-stub-serial">{t("serial", { serial })}</span>
      <span>
        {lotNumber === null
          ? t("yourBid")
          : t("lotYourBid", { number: formatLotNumber(lotNumber) })}
      </span>
    </p>
  );
}

function CurrencySelect({
  options,
  selectedId,
  torn,
  onChange,
}: {
  options: BidStubCurrencyOption[];
  selectedId: string;
  torn: boolean;
  onChange: (profileId: string) => void;
}) {
  const t = useTranslations("item.bid");
  if (options.length === 0) return null;
  return (
    <select
      aria-label={t("currency")}
      className="select h-auto min-h-11 w-full bg-white/55 [&::picker(select)]:bg-base-100"
      value={selectedId}
      disabled={torn}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name} ({option.symbol})
        </option>
      ))}
    </select>
  );
}

function errorProps(ids: FieldIds, error: string | null) {
  return error
    ? { "aria-invalid": true as const, "aria-describedby": ids.error }
    : {};
}

function ScalarAmount({
  ids,
  stub,
  torn,
  fieldRef,
}: {
  ids: FieldIds;
  stub: BidStubProps;
  torn: boolean;
  fieldRef?: Ref<HTMLInputElement>;
}) {
  return (
    <div className="relative flex items-center">
      <input
        ref={fieldRef}
        id={ids.field}
        type="number"
        inputMode="decimal"
        autoComplete="off"
        value={stub.values.amount}
        readOnly={torn}
        tabIndex={torn ? -1 : undefined}
        onChange={(event) =>
          stub.onValuesChange({ amount: event.target.value })
        }
        placeholder={stub.minimumInput}
        min={stub.minimumInput}
        step={stub.step}
        required
        {...errorProps(ids, stub.error)}
        className="input bid-amount h-auto min-h-14 w-full bg-white/55 py-2 pr-12 text-[1.375rem] font-extrabold text-pen tabular-nums placeholder:font-semibold placeholder:text-base-content/40"
      />
      <span
        className="pointer-events-none absolute right-3.5 text-sm font-bold text-ink-3"
        aria-hidden="true"
      >
        {stub.unit}
      </span>
    </div>
  );
}

function DenominationAmount({
  ids,
  stub,
  torn,
  fieldRef,
}: {
  ids: FieldIds;
  stub: BidStubProps;
  torn: boolean;
  fieldRef?: Ref<HTMLInputElement>;
}) {
  const setComponent = (key: string, value: string) =>
    stub.onValuesChange({
      denominations: { ...stub.values.denominations, [key]: value },
    });

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {stub.denominations.map((component, index) => (
        <label key={component.key} className="grid gap-1">
          <span className="text-xs font-semibold text-ink-3">
            {component.label}
          </span>
          <input
            ref={index === 0 ? fieldRef : undefined}
            id={index === 0 ? ids.field : undefined}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={stub.values.denominations[component.key] ?? ""}
            readOnly={torn}
            tabIndex={torn ? -1 : undefined}
            onChange={(event) =>
              setComponent(component.key, event.target.value)
            }
            {...errorProps(ids, stub.error)}
            className="input h-auto min-h-11 w-full bg-white/55 font-bold text-pen tabular-nums"
          />
        </label>
      ))}
    </div>
  );
}

function AmountField({
  ids,
  stub,
  torn,
  fieldRef,
}: {
  ids: FieldIds;
  stub: BidStubProps;
  torn: boolean;
  fieldRef?: Ref<HTMLInputElement>;
}) {
  const t = useTranslations("item.bid");
  const Amount =
    stub.denominations.length > 0 ? DenominationAmount : ScalarAmount;

  return (
    <div className="grid gap-2">
      <label
        htmlFor={ids.field}
        className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold"
      >
        <span>{t("yourBid")}</span>
        <small className="text-[0.8125rem] font-semibold text-ink-3 tabular-nums">
          {t("minBidLine", { amount: stub.minimumLabel })}
        </small>
      </label>
      <Amount ids={ids} stub={stub} torn={torn} fieldRef={fieldRef} />
      {stub.error && (
        <p
          id={ids.error}
          role="alert"
          className="text-[0.8125rem] font-semibold text-error"
        >
          {stub.error}
        </p>
      )}
    </div>
  );
}

function AnonymousOption({
  ids,
  stub,
  torn,
}: {
  ids: FieldIds;
  stub: BidStubProps;
  torn: boolean;
}) {
  const t = useTranslations("item.bid");
  const checked = stub.values.isAnonymous;
  return (
    <div className="grid gap-1">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={checked}
          disabled={torn}
          onChange={(event) =>
            stub.onValuesChange({ isAnonymous: event.target.checked })
          }
          aria-describedby={checked ? ids.hint : undefined}
          className="checkbox checkbox-sm checkbox-primary"
        />
        {t("bidAsAnonymous")}
      </label>
      {checked && (
        <p id={ids.hint} className="ml-8 text-[0.8125rem] text-ink-3">
          {t("anonymousTooltip")}
        </p>
      )}
    </div>
  );
}

function SubmitButton({ stub, torn }: { stub: BidStubProps; torn: boolean }) {
  const t = useTranslations("item.bid");
  if (torn) {
    return (
      <Button
        type="button"
        tabIndex={-1}
        variant="primary"
        size="lg"
        modifier="block"
        className="h-auto min-h-[3.25rem] py-2"
        icon={
          <span
            className="icon-[tabler--circle-check] size-5"
            aria-hidden="true"
          ></span>
        }
      >
        {t("bidPlacedShort")}
      </Button>
    );
  }
  return (
    <Button
      type="submit"
      variant="primary"
      size="lg"
      modifier="block"
      className="h-auto min-h-[3.25rem] py-2"
      isLoading={stub.isSubmitting}
      loadingText={t("placingBid")}
      disabled={stub.isLocked}
      icon={
        <span className="icon-[tabler--gavel] size-5" aria-hidden="true"></span>
      }
    >
      {t("placeBid")}
    </Button>
  );
}

export function BidStub({
  torn = false,
  stubRef,
  fieldRef,
  ...stub
}: BidStubViewProps) {
  const id = useId();
  const ids: FieldIds = {
    field: `${id}-amount`,
    error: `${id}-error`,
    hint: `${id}-hint`,
  };

  return (
    <div ref={stubRef} className="bid-stub">
      <StubHead serial={stub.serial} lotNumber={stub.lotNumber} />
      <form noValidate onSubmit={stub.onSubmit} className="grid gap-3.5">
        <CurrencySelect
          options={stub.currencyOptions}
          selectedId={stub.selectedProfileId}
          torn={torn}
          onChange={(profileId) => stub.onValuesChange({ profileId })}
        />
        <AmountField ids={ids} stub={stub} torn={torn} fieldRef={fieldRef} />
        {stub.allowAnonymous && (
          <AnonymousOption ids={ids} stub={stub} torn={torn} />
        )}
        <SubmitButton stub={stub} torn={torn} />
      </form>
    </div>
  );
}
