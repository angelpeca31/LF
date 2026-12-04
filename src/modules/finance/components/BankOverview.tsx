import { useState } from "react";
import type { CSSProperties } from "react";
import { Panel, Dialog, Progress } from "../../../shared/components/Dashboard";
import { Icon } from "../../../shared/components/Icon";
import { useFinance } from "../data/FinanceProvider";
import { institutionFor } from "../data/institutions";
import {
  institutionSummary,
  creditDetails,
  setAccountFlags,
} from "../domain/bankAdministration";
import { balances, money, type Account } from "../domain/ledger";
import { BankRegistration } from "./BankRegistration";
import { GoalForm } from "./FinanceForms";
import "../banks.css";
const labels = { debit: "Débito", credit: "Crédito", savings: "Ahorro" };
export function BankOverview({
  onEdit,
  onDelete,
}: {
  onNew: () => void;
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
}) {
  const { state, commit, mode } = useFinance();
  const [selected, setSelected] = useState<string | null>(null),
    [registration, setRegistration] = useState<string | null | false>(false),
    [showAll, setShowAll] = useState(false),
    [movementsFor, setMovementsFor] = useState<string | null>(null),
    [archive, setArchive] = useState<Account | null>(null),
    [goalFor, setGoalFor] = useState<string | null>(null),
    [error, setError] = useState("");
  const banks = state.banks.map((bank) => institutionSummary(state, bank)),
    bank = banks.find((b) => b.id === selected),
    current = balances(state);
  function flag(id: string, flags: Parameters<typeof setAccountFlags>[2]) {
    try {
      commit(setAccountFlags(state, id, flags));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <Panel
      title="Mis bancos"
      icon="money"
      className="finance-section bank-hub"
      action={
        <button
          type="button"
          className="text-link"
          disabled={mode === "legacy"}
          onClick={() => setRegistration(null)}
        >
          + Agregar banco
        </button>
      }
    >
      <p className="fine-print">
        Tus instituciones y cuentas · MXN · captura manual
      </p>
      <div className="institution-grid">
        {banks.map((b) => {
          const brand = institutionFor(b);
          return (
            <button
              type="button"
              key={b.id}
              className={`institution-card ${selected === b.id ? "selected" : ""}`}
              style={
                {
                  "--bank-color": brand.color,
                  "--bank-tint": brand.accent,
                } as CSSProperties
              }
              onClick={() => {
                setSelected(selected === b.id ? null : b.id);
                setMovementsFor(null);
              }}
              aria-expanded={selected === b.id}
            >
              <span
                className="institution-mark"
                aria-label={`Identificador de ${b.name}`}
              >
                {brand.logo ? (
                  <img src={brand.logo} alt={b.name} />
                ) : (
                  brand.monogram
                )}
              </span>
              <span className="institution-name">
                <strong>{b.name}</strong>
                <small>
                  {b.accounts.length}{" "}
                  {b.accounts.length === 1 ? "cuenta" : "cuentas"}
                </small>
              </span>
              <span className="institution-debit">
                <small>Saldo en débito</small>
                <strong>{money(b.debit)}</strong>
              </span>
              <span className="institution-types">
                {b.types.map((t) => (
                  <span key={t}>{labels[t]}</span>
                ))}
                {!b.types.length && <span>Sin cuentas</span>}
              </span>
            </button>
          );
        })}
      </div>
      {!banks.length && (
        <div className="empty-state">
          <Icon name="money" size={32} />
          <h3>Agrega tu primera institución</h3>
          <p>Selecciona un banco o registra uno personalizado.</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setRegistration(null)}
          >
            Agregar banco y cuentas
          </button>
        </div>
      )}
      {bank && (
        <section
          className="institution-detail"
          aria-label={`Cuentas de ${bank.name}`}
        >
          <header>
            <div>
              <h3>{bank.name}</h3>
              <p>{bank.accounts.length} cuentas registradas</p>
            </div>
            <button
              className="text-link"
              type="button"
              disabled={mode === "legacy"}
              onClick={() => setRegistration(bank.id)}
            >
              + Nueva cuenta
            </button>
            <button
              className="text-link"
              type="button"
              onClick={() => setSelected(null)}
            >
              Cerrar detalle
            </button>
          </header>
          <label className="bank-show-all">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
            />
            Mostrar ocultas y archivadas
          </label>
          <div className="institution-accounts">
            {bank.accounts
              .filter((a) => showAll || (!a.hidden && !a.archived))
              .map((account) => {
                const brand = institutionFor(bank),
                  credit =
                    account.type === "credit"
                      ? creditDetails(state, account)
                      : null,
                  goal = state.goals.find((g) => g.accountId === account.id);
                return (
                  <article
                    className={`institution-account type-${account.type}`}
                    key={account.id}
                    style={
                      {
                        "--bank-color": brand.color,
                        "--bank-tint": brand.accent,
                      } as CSSProperties
                    }
                  >
                    <header>
                      <div>
                        <small>
                          {labels[account.type]}
                          {account.archived
                            ? " · Archivada"
                            : account.hidden
                              ? " · Oculta"
                              : ""}
                        </small>
                        <h4>{account.name}</h4>
                      </div>
                      <details className="account-context">
                        <summary aria-label={`Opciones de ${account.name}`}>
                          ⋯
                        </summary>
                        <div>
                          <button
                            type="button"
                            disabled={mode === "legacy"}
                            onClick={() => onEdit(account)}
                          >
                            Editar cuenta
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMovementsFor(
                                movementsFor === account.id ? null : account.id,
                              )
                            }
                          >
                            Consultar movimientos
                          </button>
                          {credit && (
                            <button
                              type="button"
                              disabled={mode === "legacy"}
                              onClick={() => onEdit(account)}
                            >
                              Configurar recordatorios
                            </button>
                          )}
                          {credit && (
                            <button
                              type="button"
                              disabled={mode === "legacy"}
                              onClick={() =>
                                flag(account.id, {
                                  reminders: account.reminders === false,
                                })
                              }
                            >
                              {account.reminders === false
                                ? "Activar"
                                : "Desactivar"}{" "}
                              recordatorios
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={mode === "legacy"}
                            onClick={() =>
                              flag(account.id, { hidden: !account.hidden })
                            }
                          >
                            {account.hidden
                              ? "Mostrar en resumen"
                              : "Ocultar del resumen"}
                          </button>
                          <button
                            type="button"
                            disabled={mode === "legacy"}
                            onClick={() => setArchive(account)}
                          >
                            {account.archived
                              ? "Restaurar cuenta"
                              : "Archivar cuenta"}
                          </button>
                          <button
                            type="button"
                            className="destructive"
                            disabled={mode === "legacy"}
                            onClick={() => onDelete(account)}
                          >
                            Eliminar cuenta
                          </button>
                        </div>
                      </details>
                    </header>
                    {credit ? (
                      <>
                        <div className="credit-card-art">
                          <span>{bank.name}</span>
                          <strong>{account.name}</strong>
                          <small>
                            {account.last4
                              ? `•••• ${account.last4}`
                              : "Sin número registrado"}
                          </small>
                        </div>
                        <dl className="account-money-grid">
                          <div>
                            <dt>Deuda actual</dt>
                            <dd>{money(credit.debt)}</dd>
                          </div>
                          <div>
                            <dt>Crédito disponible</dt>
                            <dd>{money(credit.available)}</dd>
                          </div>
                          <div>
                            <dt>Límite de crédito</dt>
                            <dd>{money(account.limit)}</dd>
                          </div>
                        </dl>
                        <Progress
                          value={credit.debt}
                          max={account.limit}
                          label={`Utilización de ${account.name}`}
                        />
                        <p className="account-date-row">
                          <span>Corte: día {account.cutDay}</span>
                          <span>Pago: día {account.payDay}</span>
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="account-balance-label">
                          {account.type === "savings"
                            ? "Saldo acumulado"
                            : "Saldo disponible"}
                        </p>
                        <strong className="account-main-balance">
                          {money(current[account.id])}
                        </strong>
                        {account.last4 && (
                          <small>Terminación {account.last4}</small>
                        )}
                        {account.type === "savings" &&
                          (goal ? (
                            <>
                              <p>
                                {goal.name} · {money(goal.target)}
                              </p>
                              <Progress
                                value={current[account.id]}
                                max={goal.target}
                                label={`Cumplimiento de ${goal.name}`}
                              />
                              <small>
                                {Math.round(
                                  (current[account.id] / goal.target) * 100,
                                )}{" "}
                                % de la meta
                              </small>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="text-link"
                              onClick={() => setGoalFor(account.id)}
                            >
                              Definir meta de ahorro
                            </button>
                          ))}
                      </>
                    )}
                    <button
                      type="button"
                      className="text-link account-movements-link"
                      onClick={() =>
                        setMovementsFor(
                          movementsFor === account.id ? null : account.id,
                        )
                      }
                    >
                      Movimientos recientes
                    </button>
                    {movementsFor === account.id && (
                      <div
                        className="account-recent"
                        aria-label={`Movimientos de ${account.name}`}
                      >
                        {state.movements
                          .filter(
                            (m) =>
                              m.accountId === account.id ||
                              m.destinationId === account.id,
                          )
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .slice(0, 8)
                          .map((m) => (
                            <div key={m.id}>
                              <span>
                                {m.note ||
                                  {
                                    income: "Ingreso",
                                    expense: "Gasto",
                                    transfer: "Transferencia",
                                  }[m.type]}
                                <small>{m.date}</small>
                              </span>
                              <strong>{money(m.amount)}</strong>
                            </div>
                          ))}
                        {!state.movements.some(
                          (m) =>
                            m.accountId === account.id ||
                            m.destinationId === account.id,
                        ) && <p>Sin movimientos registrados.</p>}
                      </div>
                    )}
                  </article>
                );
              })}
          </div>
          {!showAll && bank.accounts.some((a) => a.hidden || a.archived) && (
            <p className="fine-print">
              Hay cuentas ocultas o archivadas. Sus saldos siguen incluidos en
              los totales.
            </p>
          )}
        </section>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {registration !== false && (
        <Dialog
          title={registration ? "Agregar cuentas" : "Agregar banco y cuentas"}
          note="Registro manual local. No conectamos con tu banco ni solicitamos credenciales."
          className="bank-registration-dialog"
          onClose={() => setRegistration(false)}
        >
          <BankRegistration
            bankId={registration ?? undefined}
            onClose={() => setRegistration(false)}
          />
        </Dialog>
      )}
      {archive && (
        <Dialog
          title={archive.archived ? "Restaurar cuenta" : "Archivar cuenta"}
          note="Los movimientos, saldos y fechas se conservan."
          onClose={() => setArchive(null)}
        >
          <p>
            {archive.archived
              ? "La cuenta volverá al detalle de tu banco."
              : "La cuenta se retirará de la vista habitual. El dinero no se transfiere ni desaparece de los totales."}
          </p>
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              flag(archive.id, { archived: !archive.archived });
              setArchive(null);
            }}
          >
            Confirmar {archive.archived ? "restauración" : "archivo"}
          </button>
        </Dialog>
      )}
      {goalFor && (
        <Dialog
          title="Meta de ahorro"
          note="La meta utiliza el saldo de una cuenta; no crea fondos adicionales."
          onClose={() => setGoalFor(null)}
        >
          <GoalForm accountId={goalFor} onClose={() => setGoalFor(null)} />
        </Dialog>
      )}
    </Panel>
  );
}
