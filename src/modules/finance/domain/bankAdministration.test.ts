import { describe, it, expect } from "vitest";
import { initialFinance, emptyFinance } from "../data/fixtures";
import {
  balances,
  overview,
  validateState,
  upcomingDates,
  type Account,
} from "./ledger";
import {
  creditDetails,
  institutionSummary,
  registerBankAccounts,
  setAccountFlags,
} from "./bankAdministration";
import { institutions } from "../data/institutions";
describe("Administrador bancario, totales y aislamiento", () => {
  it("mantiene catálogo único y no inventa logos autorizados", () => {
    expect(institutions).toHaveLength(10);
    expect(new Set(institutions.map((i) => i.id)).size).toBe(10);
    expect(institutions.every((i) => i.logo === null)).toBe(true);
  });
  it("inicia finanzas personales vacías y conserva los ejemplos en un espacio separado", () => {
    const real = emptyFinance("owner"),
      demo = initialFinance();
    expect(real.dataScope).toBe("real");
    expect(demo.dataScope).toBe("demo");
    expect(overview(real)).toMatchObject({
      debit: 0,
      credit: 0,
      savings: 0,
      limit: 0,
      target: 0,
    });
    expect(demo.banks.map((b) => b.id)).toEqual([
      "aurora",
      "norte",
      "horizonte",
    ]);
    expect(overview(demo).debit).toBe(1405000);
  });
  it("registra varios tipos y múltiples cuentas del mismo tipo sin duplicar banco", () => {
    let s = emptyFinance("owner");
    const bank = {
      id: "bbva-personal",
      institutionId: "bbva",
      name: "BBVA",
      enabled: true,
      ownerId: "owner",
    };
    const base: Account = {
      id: "debit1",
      bankId: bank.id,
      name: "Cuenta 1",
      type: "debit",
      opening: 10000,
      limit: 0,
      reference: 0,
      cutDay: 1,
      payDay: 1,
      ownerId: "owner",
    };
    s = registerBankAccounts(s, bank, [
      base,
      { ...base, id: "debit2", name: "Cuenta 2", opening: 20000 },
      {
        ...base,
        id: "credit",
        name: "Tarjeta",
        type: "credit",
        opening: 3000,
        limit: 20000,
        cutDay: 10,
        payDay: 25,
      },
    ]);
    expect(s.banks).toHaveLength(1);
    expect(institutionSummary(s, bank)).toMatchObject({
      debit: 30000,
      types: ["debit", "credit"],
    });
    s = registerBankAccounts(s, bank, [
      { ...base, id: "saving", type: "savings", opening: 5000 },
    ]);
    expect(s.banks).toHaveLength(1);
    expect(overview(s)).toMatchObject({
      debit: 30000,
      savings: 5000,
      credit: 3000,
    });
  });
  it("distingue deuda, disponible y límite sin convertirlos en el mismo importe", () => {
    const s = initialFinance(),
      card = s.accounts.find((a) => a.type === "credit")!;
    expect(creditDetails(s, card)).toMatchObject({
      debt: 320000,
      available: 1180000,
    });
    expect(creditDetails(s, card).utilization).toBeCloseTo(320000 / 1500000);
  });
  it("ocultar y archivar conservan saldos y el historial, y permiten restauración", () => {
    const original = initialFinance(),
      summary = overview(original),
      history = original.movements;
    let s = setAccountFlags(original, "daily", { hidden: true });
    s = setAccountFlags(s, "card", { archived: true });
    expect(overview(s)).toEqual(summary);
    expect(s.movements).toBe(history);
    expect(balances(s)).toEqual(balances(original));
    expect(
      institutionSummary(s, s.banks[0]).visible.some((a) => a.id === "daily"),
    ).toBe(false);
    s = setAccountFlags(s, "daily", { hidden: false });
    expect(
      institutionSummary(s, s.banks[0]).visible.some((a) => a.id === "daily"),
    ).toBe(true);
  });
  it("no suma dos veces ahorro ni inventa metas o porcentajes de referencia", () => {
    const s = initialFinance();
    expect(overview(s)).toMatchObject({
      debit: 1405000,
      savings: 1800000,
      goalSaved: 1800000,
      target: 3000000,
    });
    s.goals = [];
    expect(overview(s)).toMatchObject({
      savings: 1800000,
      target: 0,
      goalSaved: 0,
    });
    s.accounts[0].reference = 0;
    expect(() => validateState(s)).not.toThrow();
  });
  it("protege propietario y rechaza números de tarjeta que no sean cuatro dígitos", () => {
    const s = initialFinance();
    s.accounts[0].ownerId = "other";
    expect(() => validateState(s)).toThrow("propietario");
    s.accounts[0].ownerId = s.ownerId;
    s.accounts[0].last4 = "1234567812345678";
    expect(() => validateState(s)).toThrow("cuatro dígitos");
    s.accounts[0].last4 = "1234";
    expect(() => validateState(s)).not.toThrow();
  });
  it("conserva corte/pago al ocultar y respeta la configuración de recordatorios", () => {
    const s = initialFinance(),
      before = upcomingDates(s, "2026-12-04");
    expect(
      upcomingDates(setAccountFlags(s, "card", { hidden: true }), "2026-12-04"),
    ).toEqual(before);
    expect(
      upcomingDates(
        setAccountFlags(s, "card", { reminders: false }),
        "2026-12-04",
      ),
    ).toEqual([]);
    expect(s.accounts.find((a) => a.id === "card")).toMatchObject({
      cutDay: 10,
      payDay: 25,
    });
  });
});
