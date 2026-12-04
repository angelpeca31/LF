import { useState } from "react";
import { useFinance } from "../data/FinanceProvider";
import { institutions } from "../data/institutions";
import { parseMoney, type AccountType, type Account } from "../domain/ledger";
import { registerBankAccounts } from "../domain/bankAdministration";
const names = { debit: "Débito", credit: "Crédito", savings: "Ahorro" };
export function BankRegistration({
  onClose,
  bankId,
}: {
  onClose: () => void;
  bankId?: string;
}) {
  const { state, commit } = useFinance(),
    [institution, setInstitution] = useState("bbva"),
    [types, setTypes] = useState<AccountType[]>(["debit"]),
    [rows, setRows] = useState([
      { id: crypto.randomUUID(), type: "debit" as AccountType },
    ]),
    [error, setError] = useState("");
  const existing = state.banks.find((b) => b.id === bankId);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        try {
          const data = new FormData(event.currentTarget),
            preset = institutions.find((i) => i.id === institution);
          const bank = existing ??
            state.banks.find(
              (b) =>
                b.institutionId === institution && institution !== "custom",
            ) ?? {
              id: crypto.randomUUID(),
              name: preset?.name ?? String(data.get("customName")).trim(),
              enabled: true,
              institutionId: institution,
              ownerId: state.ownerId,
            };
          const accounts: Account[] = rows
            .filter((r) => types.includes(r.type))
            .map((r) => {
              const get = (key: string) =>
                String(data.get(`${r.id}-${key}`) ?? "");
              return {
                id: r.id,
                bankId: bank.id,
                ownerId: state.ownerId,
                name: get("name").trim(),
                type: r.type,
                opening: parseMoney(get("opening")),
                limit: r.type === "credit" ? parseMoney(get("limit")) : 0,
                reference:
                  r.type === "debit" && get("reference")
                    ? parseMoney(get("reference"))
                    : 0,
                cutDay: r.type === "credit" ? Number(get("cut")) : 1,
                payDay: r.type === "credit" ? Number(get("pay")) : 1,
                last4: get("last4") || undefined,
                reminders: true,
              };
            });
          const goals = accounts
            .filter((a) => a.type === "savings")
            .flatMap((a) => {
              const value = String(data.get(`${a.id}-goal`) ?? "");
              return value
                ? [
                    {
                      id: crypto.randomUUID(),
                      accountId: a.id,
                      name: `Meta · ${a.name}`,
                      target: parseMoney(value),
                    },
                  ]
                : [];
            });
          if (!accounts.length)
            throw new Error("Selecciona al menos un tipo de cuenta.");
          commit(registerBankAccounts(state, bank, accounts, goals));
          onClose();
        } catch (reason) {
          setError((reason as Error).message);
        }
      }}
    >
      {!existing ? (
        <>
          <label>
            Institución
            <select
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            >
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
              <option value="custom">Otra institución</option>
            </select>
          </label>
          {institution === "custom" && (
            <label>
              Nombre de la institución
              <input name="customName" required maxLength={40} />
            </label>
          )}
        </>
      ) : (
        <h3>{existing.name}</h3>
      )}
      <fieldset>
        <legend>Tipos de cuenta</legend>
        <div className="bank-type-options">
          {(["debit", "credit", "savings"] as const).map((type) => (
            <label key={type}>
              <input
                type="checkbox"
                checked={types.includes(type)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setTypes([...types, type]);
                    if (!rows.some((r) => r.type === type))
                      setRows([...rows, { id: crypto.randomUUID(), type }]);
                  } else setTypes(types.filter((t) => t !== type));
                }}
              />
              {names[type]}
            </label>
          ))}
        </div>
      </fieldset>
      {rows
        .filter((row) => types.includes(row.type))
        .map((row, index) => (
          <fieldset key={row.id}>
            <legend>
              {names[row.type]} · cuenta {index + 1}
            </legend>
            <label>
              Nombre de la cuenta
              <input name={`${row.id}-name`} required maxLength={40} />
            </label>
            <div className="form-columns">
              <label>
                {row.type === "credit"
                  ? "Deuda inicial (MXN)"
                  : "Saldo inicial (MXN)"}
                <input
                  name={`${row.id}-opening`}
                  type="number"
                  min="0"
                  step=".01"
                  required
                  defaultValue="0"
                />
              </label>
              <label>
                Últimos cuatro dígitos (opcional)
                <input
                  name={`${row.id}-last4`}
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  minLength={4}
                  maxLength={4}
                  autoComplete="off"
                />
              </label>
            </div>
            {row.type === "credit" ? (
              <>
                <label>
                  Límite de crédito (MXN)
                  <input
                    name={`${row.id}-limit`}
                    type="number"
                    min=".01"
                    step=".01"
                    required
                  />
                </label>
                <div className="form-columns">
                  <label>
                    Día de corte
                    <input
                      name={`${row.id}-cut`}
                      type="number"
                      min="1"
                      max="31"
                      required
                    />
                  </label>
                  <label>
                    Día límite de pago
                    <input
                      name={`${row.id}-pay`}
                      type="number"
                      min="1"
                      max="31"
                      required
                    />
                  </label>
                </div>
              </>
            ) : row.type === "savings" ? (
              <label>
                Meta de ahorro (MXN, opcional)
                <input
                  name={`${row.id}-goal`}
                  type="number"
                  min=".01"
                  step=".01"
                />
              </label>
            ) : (
              <label>
                Referencia de liquidez (MXN, opcional)
                <input
                  name={`${row.id}-reference`}
                  type="number"
                  min=".01"
                  step=".01"
                />
              </label>
            )}
            <button
              type="button"
              className="text-link"
              onClick={() =>
                setRows([...rows, { id: crypto.randomUUID(), type: row.type }])
              }
            >
              + Otra cuenta de {names[row.type].toLowerCase()}
            </button>
            {rows.filter((r) => r.type === row.type).length > 1 && (
              <button
                type="button"
                className="text-link"
                onClick={() => setRows(rows.filter((r) => r.id !== row.id))}
              >
                Quitar formulario
              </button>
            )}
          </fieldset>
        ))}
      <p className="fine-print">
        Solo captura manual. No registres números completos de tarjeta, CVV,
        NIP, contraseñas ni credenciales.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button type="submit" className="primary-button">
        Guardar banco y cuentas
      </button>
    </form>
  );
}
