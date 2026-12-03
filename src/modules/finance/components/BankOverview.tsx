import { useState } from "react";
import { Panel } from "../../../shared/components/Dashboard";
import { Icon } from "../../../shared/components/Icon";
import { useFinance } from "../data/FinanceProvider";
import { bankSummaries } from "../domain/banks";
import { balances, money } from "../domain/ledger";
import type { Account } from "../domain/ledger";
const labels = { debit: "Débito", credit: "Crédito", savings: "Ahorro" };
export function BankOverview({
  onNew,
  onEdit,
  onDelete,
}: {
  onNew: () => void;
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
}) {
  const { state, commit } = useFinance();
  const [manage, setManage] = useState(false);
  const [error, setError] = useState("");
  const current = balances(state),
    banks = bankSummaries(state);
  function toggle(id: string) {
    try {
      commit({
        ...state,
        banks: state.banks.map((bank) =>
          bank.id === id ? { ...bank, enabled: !bank.enabled } : bank,
        ),
      });
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "No se pudo cambiar el banco.",
      );
    }
  }
  function accountRow(account: Account) {
    return (
      <div className="bank-account-row" key={account.id}>
        <div>
          <strong>{account.name}</strong>
          <small>
            {labels[account.type]} ·{" "}
            {account.type === "credit" ? "Deuda" : "Saldo a favor"}:{" "}
            {money(current[account.id])}
          </small>
          {account.type === "credit" && (
            <small>
              Corte: día {account.cutDay} · Pago: día {account.payDay}
            </small>
          )}
        </div>
        <div className="row-actions">
          <button
            className="text-link"
            onClick={() => onEdit(account)}
            aria-label={`Editar cuenta ${account.name}`}
          >
            Editar
          </button>
          <button
            className="text-link destructive"
            onClick={() => onDelete(account)}
            aria-label={`Eliminar cuenta ${account.name}`}
          >
            Eliminar
          </button>
        </div>
      </div>
    );
  }
  return (
    <Panel
      title="Mis bancos"
      icon="money"
      className="finance-section"
      action={
        <button className="text-link" onClick={onNew}>
          <Icon name="plus" size={15} />
          Nueva cuenta
        </button>
      }
    >
      <p className="fine-print bank-overview-note">
        Bancos habilitados con saldo a favor o deuda. Importes agrupados por
        banco · MXN.
      </p>
      <div className="bank-cards">
        {banks.map((bank) => (
          <article className="bank-card bank-overview-card" key={bank.id}>
            <div className="bank-card-top">
              <span>
                Habilitado · {bank.accounts.length}{" "}
                {bank.accounts.length === 1
                  ? "cuenta con saldo"
                  : "cuentas con saldo"}
              </span>
              <Icon name="money" size={22} />
            </div>
            <h3>{bank.name}</h3>
            <dl className="bank-totals">
              <div>
                <dt>Saldo a favor</dt>
                <dd>{money(bank.assets)}</dd>
              </div>
              <div className="bank-debt">
                <dt>Saldo en contra</dt>
                <dd>{money(bank.debt)}</dd>
              </div>
            </dl>
            <div className="bank-net">
              <span>Balance neto</span>
              <strong>{money(bank.net)}</strong>
            </div>
            <details className="bank-account-details">
              <summary>Ver cuentas con saldo</summary>
              {bank.accounts.map(accountRow)}
            </details>
          </article>
        ))}
      </div>
      {!banks.length && (
        <div className="empty-state">
          <Icon name="money" size={35} />
          <h3>No hay bancos habilitados con saldo</h3>
          <p>
            Habilita un banco o agrega saldo a una de sus cuentas desde la
            administración.
          </p>
        </div>
      )}
      <button
        className="secondary-button bank-manage-toggle"
        aria-expanded={manage}
        aria-controls="bank-management"
        onClick={() => setManage((value) => !value)}
      >
        {manage ? "Cerrar administración" : "Administrar bancos y cuentas"}
      </button>
      {manage && (
        <div id="bank-management" className="bank-management">
          <h3>Bancos disponibles</h3>
          <p className="fine-print">
            Habilitar controla su visibilidad en este resumen. Todos los saldos
            siguen incluidos en los totales, Inicio, movimientos y
            recordatorios.
          </p>
          {state.banks.map((bank) => (
            <section className="bank-management-item" key={bank.id}>
              <label className="bank-enable">
                <input
                  type="checkbox"
                  checked={bank.enabled}
                  onChange={() => toggle(bank.id)}
                />
                <span>
                  {bank.name}
                  <small>
                    {bank.enabled ? "Habilitado" : "Oculto del resumen"}
                  </small>
                </span>
              </label>
              {state.accounts
                .filter((account) => account.bankId === bank.id)
                .map(accountRow)}
              {!state.accounts.some(
                (account) => account.bankId === bank.id,
              ) && (
                <p className="fine-print">
                  Sin cuentas. Usa Nueva cuenta para asociar una.
                </p>
              )}
            </section>
          ))}
          <form
            className="bank-add-form"
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const name = String(
                new FormData(form).get("bankName") ?? "",
              ).trim();
              if (
                state.banks.some(
                  (bank) =>
                    bank.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
                )
              ) {
                setError("Ya existe un banco con ese nombre.");
                return;
              }
              try {
                commit({
                  ...state,
                  banks: [
                    ...state.banks,
                    { id: crypto.randomUUID(), name, enabled: true },
                  ],
                });
                setError("");
                form.reset();
              } catch (reason) {
                setError(
                  reason instanceof Error
                    ? reason.message
                    : "No se pudo agregar el banco.",
                );
              }
            }}
          >
            <label>
              Nombre del banco de demostración
              <input
                name="bankName"
                required
                maxLength={40}
                placeholder="Ej. Banco de prueba"
                autoComplete="off"
              />
            </label>
            <button className="primary-button" type="submit">
              Agregar banco
            </button>
          </form>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </Panel>
  );
}

import "../banks.css";
