import { useState } from "react";
import { ActivitySummary } from "../fitness/components/ActivitySummary";
import { Avatar } from "../../shared/components/Avatar";
import {
  PageHeading,
  Panel,
  Progress,
  Ring,
  Action,
  Dialog,
  FoodArt,
} from "../../shared/components/Dashboard";
import { Icon } from "../../shared/components/Icon";
import { useDemo, meals } from "../../shared/demo";
export function NutritionPage() {
  const {
    avatar,
    completed,
    setCompleted,
    goal,
    setGoal,
    shopping,
    setShopping,
    vegetarian,
    setVegetarian,
  } = useDemo();
  const [dialog, setDialog] = useState<
    "goal" | "menu" | "plan" | "shopping" | "preferences" | null
  >(null);
  const [day, setDay] = useState(3);
  const totals = meals.reduce(
    (sum, meal, index) =>
      completed.includes(index)
        ? {
            kcal: sum.kcal + meal.kcal,
            protein: sum.protein + meal.protein,
            carbs: sum.carbs + meal.carbs,
            fat: sum.fat + meal.fat,
          }
        : sum,
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  const toggle = (index: number) =>
    setCompleted((previous) =>
      previous.includes(index)
        ? previous.filter((value) => value !== index)
        : [...previous, index],
    );
  return (
    <>
      <PageHeading
        title="Alimentación"
        subtitle="Comer bien empieza con un plan que va contigo."
        icon="food"
      />
      <ActivitySummary />
      <div className="nutrition-top">
        <section className="card goal-card">
          <div className="goal-avatar">
            <Avatar style={avatar} />
          </div>
          <div>
            <p className="section-caption">UN PASO A LA VEZ</p>
            <h2>Mi objetivo</h2>
            <button className="goal-select" onClick={() => setDialog("goal")}>
              <span>◎</span>
              {goal}
              <Icon name="arrow" size={16} />
            </button>
            <div className="progress-label">
              <span>Comidas de hoy</span>
              <strong>{completed.length}/3</strong>
            </div>
            <Progress
              value={completed.length}
              max={3}
              label="Comidas completadas"
            />
          </div>
        </section>
        <section className="card ai-card">
          <div className="ai-copy">
            <span className="status">PLANIFICACIÓN · PRÓXIMAMENTE CON IA</span>
            <h2>Tu menú, a tu medida.</h2>
            <p>
              Un espacio para organizar tus comidas,
              <br />
              tus preferencias y tus objetivos.
            </p>
            <button
              className="primary-button"
              onClick={() => setDialog("plan")}
            >
              <Icon name="spark" size={20} />
              Explorar plan de ejemplo
            </button>
            <small>Ejemplo local. No se utiliza inteligencia artificial.</small>
          </div>
          <FoodArt />
        </section>
      </div>
      <div className="nutrition-middle">
        <Panel title="Consumo de hoy" icon="food">
          <div className="consumption">
            <Ring
              value={totals.kcal}
              max={2200}
              label={totals.kcal.toLocaleString("es-MX")}
              detail="kcal de 2,200"
            />
            <div className="macros">
              <div>
                <i className="macro-dot peach" />
                <span>
                  Proteínas<strong>{totals.protein} g</strong>
                </span>
              </div>
              <div>
                <i className="macro-dot yellow" />
                <span>
                  Carbohidratos<strong>{totals.carbs} g</strong>
                </span>
              </div>
              <div>
                <i className="macro-dot pink" />
                <span>
                  Grasas<strong>{totals.fat} g</strong>
                </span>
              </div>
            </div>
          </div>
          <p className="fine-print">
            Suma de comidas marcadas · valores ilustrativos.
          </p>
        </Panel>
        <Panel
          title="Menú de hoy"
          icon="file"
          action={
            <button className="text-link" onClick={() => setDialog("menu")}>
              Ver detalle <Icon name="arrow" size={14} />
            </button>
          }
        >
          <div className="meal-grid">
            {meals.map((meal, index) => (
              <button
                className={`meal-card meal-${index} ${completed.includes(index) ? "completed" : ""}`}
                key={meal.name}
                onClick={() => toggle(index)}
                aria-pressed={completed.includes(index)}
              >
                <FoodArt type={index} />
                <strong>{meal.name}</strong>
                <span>
                  {completed.includes(index) ? "Completada" : "Marcar comida"}
                  {completed.includes(index) && <Icon name="check" size={13} />}
                </span>
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Plan semanal" icon="calendar">
          <p className="section-caption">SEMANA DE DEMOSTRACIÓN</p>
          <div className="week-days">
            {["L", "M", "X", "J", "V", "S", "D"].map((label, index) => (
              <button
                key={index}
                aria-label={`Ver ${["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"][index]}`}
                aria-pressed={day === index}
                className={day === index ? "selected" : ""}
                onClick={() => setDay(index)}
              >
                <span>{label}</span>
                <span className={index < 2 ? "day-check" : ""}>
                  {index < 2 ? <Icon name="check" size={14} /> : "·"}
                </span>
              </button>
            ))}
          </div>
          <p className="week-detail">
            {
              [
                "Lunes",
                "Martes",
                "Miércoles",
                "Jueves",
                "Viernes",
                "Sábado",
                "Domingo",
              ][day]
            }{" "}
            · menú de ejemplo
          </p>
          <button className="text-link" onClick={() => setDialog("plan")}>
            Consultar comidas <Icon name="arrow" size={14} />
          </button>
        </Panel>
      </div>
      <div className="nutrition-bottom">
        <Panel title="Una idea para tu día" icon="spark">
          <div className="tip-content">
            <span className="tip-illustration">
              <Icon name="food" size={40} />
            </span>
            <p>
              Prepara tu lista de compras con anticipación para organizar tus
              comidas de la semana.
            </p>
          </div>
        </Panel>
        <Panel title="Acciones rápidas" icon="spark">
          <div className="quick-grid four">
            <Action icon="file" onClick={() => setDialog("goal")}>
              Mi objetivo
            </Action>
            <Action icon="settings" onClick={() => setDialog("plan")}>
              Explorar plan
            </Action>
            <Action icon="bag" onClick={() => setDialog("shopping")}>
              Lista de compras
            </Action>
            <Action icon="food" onClick={() => setDialog("preferences")}>
              Preferencias
            </Action>
          </div>
        </Panel>
      </div>
      {dialog && (
        <Dialog
          title={
            {
              goal: "Tu objetivo alimenticio",
              menu: "Menú del día",
              plan: "Plan semanal de ejemplo",
              shopping: "Lista de compras",
              preferences: "Preferencias de demostración",
            }[dialog]
          }
          onClose={() => setDialog(null)}
        >
          {dialog === "goal" && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setDialog(null);
              }}
            >
              <label>
                Objetivo
                <select
                  value={goal}
                  onChange={(event) => setGoal(event.target.value)}
                >
                  {[
                    "Ganar masa muscular",
                    "Mantener hábitos equilibrados",
                    "Organizar mis comidas",
                  ].map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <p className="fine-print">
                Esta elección cambia la presentación. No genera una pauta
                nutricional ni modifica las calorías del ejemplo.
              </p>
              <button className="primary-button" type="submit">
                Guardar objetivo
              </button>
            </form>
          )}
          {(dialog === "menu" || dialog === "plan") && (
            <>
              <p className="fine-print">
                {dialog === "plan"
                  ? "Los siete días usan el mismo menú ilustrativo. El motor de personalización está pendiente."
                  : "Marca las comidas para actualizar el resumen de consumo."}
              </p>
              {meals.map((meal, index) => (
                <div className="menu-detail" key={meal.name}>
                  <FoodArt type={index} />
                  <div>
                    <strong>{meal.name}</strong>
                    <p>{meal.detail}</p>
                    <small>
                      {meal.kcal} kcal · {meal.protein} g proteína
                    </small>
                  </div>
                  <input
                    aria-label={`Completar ${meal.name.toLowerCase()}`}
                    type="checkbox"
                    checked={completed.includes(index)}
                    onChange={() => toggle(index)}
                  />
                </div>
              ))}
            </>
          )}
          {dialog === "shopping" && (
            <>
              {[
                "Avena",
                "Yogur natural",
                "Frutos rojos",
                "Pollo",
                "Arroz",
                "Aguacate",
                "Huevos",
                "Pan integral",
                "Vegetales",
              ].map((item) => (
                <label className="check-row" key={item}>
                  <input
                    type="checkbox"
                    checked={shopping.includes(item)}
                    onChange={() =>
                      setShopping((previous) =>
                        previous.includes(item)
                          ? previous.filter((value) => value !== item)
                          : [...previous, item],
                      )
                    }
                  />
                  {item}
                </label>
              ))}
              <p className="fine-print">
                {shopping.length} de 9 productos marcados. Lista ilustrativa,
                sin cantidades personalizadas.
              </p>
            </>
          )}
          {dialog === "preferences" && (
            <>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={vegetarian}
                  onChange={(event) => setVegetarian(event.target.checked)}
                />
                Preferencia vegetariana
              </label>
              <p className="fine-print">
                {vegetarian
                  ? "Preferencia seleccionada para la sesión."
                  : "Sin preferencia seleccionada."}{" "}
                El menú ilustrativo no se adapta automáticamente. No registres
                alergias ni información médica en esta demostración.
              </p>
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
