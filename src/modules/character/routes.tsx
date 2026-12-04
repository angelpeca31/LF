import { Avatar, initialAvatar } from "../../shared/components/Avatar";
import { PageHeading, Panel } from "../../shared/components/Dashboard";
import { useDemo } from "../../shared/demo";
import { useFitness } from "../fitness/data/FitnessProvider";
import { trainingStats } from "../fitness/domain/training";
export function CharacterPage() {
  const { avatar, setAvatar } = useDemo();
  const { state: fitness } = useFitness();
  const sporting = trainingStats(fitness);
  return (
    <>
      <PageHeading
        title="Mi personaje"
        subtitle="Un pequeño reflejo de tu estilo."
        icon="people"
      />
      <div className="character-editor">
        <section className="card avatar-stage">
          <Avatar style={avatar} />
          <p>Vista previa en tiempo real</p>
          {sporting.count > 0 && (
            <span className="positive-badge">
              {sporting.count === 1
                ? "Primera sesión registrada"
                : `${sporting.count} sesiones registradas`}
            </span>
          )}
        </section>
        <Panel title="Hazlo tuyo" icon="settings">
          <p className="fine-print">
            Primer conjunto de capas SVG. Los cambios se comparten con Inicio,
            Salud y Alimentación durante esta sesión.
          </p>
          {[
            {
              key: "skin" as const,
              label: "Tono de piel",
              colors: ["#F4D1B3", "#EAB38B", "#B97C58", "#754B38"],
            },
            {
              key: "hair" as const,
              label: "Color de cabello",
              colors: ["#302A36", "#694431", "#B8874E", "#BFC0D1"],
            },
            {
              key: "shirt" as const,
              label: "Vestimenta",
              colors: ["#55566E", "#8B5CF6", "#4A827A", "#C47C85"],
            },
          ].map((group) => (
            <fieldset key={group.key}>
              <legend>{group.label}</legend>
              <div className="swatches">
                {group.colors.map((color, index) => (
                  <button
                    aria-label={`${group.label}, opción ${index + 1}`}
                    aria-pressed={avatar[group.key] === color}
                    style={{ background: color }}
                    key={color}
                    onClick={() =>
                      setAvatar((previous) => ({
                        ...previous,
                        [group.key]: color,
                      }))
                    }
                  />
                ))}
              </div>
            </fieldset>
          ))}
          <label>
            Peinado
            <select
              value={avatar.hairstyle}
              onChange={(event) =>
                setAvatar((previous) => ({
                  ...previous,
                  hairstyle: event.target.value as "short" | "wave",
                }))
              }
            >
              <option value="wave">Ondulado</option>
              <option value="short">Corto</option>
            </select>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={avatar.accessory}
              onChange={(event) =>
                setAvatar((previous) => ({
                  ...previous,
                  accessory: event.target.checked,
                }))
              }
            />
            Usar lentes
          </label>
          <button
            className="secondary-button"
            onClick={() => setAvatar(initialAvatar)}
          >
            Restablecer personaje
          </button>
          <p className="fine-print">
            Complexión, formas de rostro y ojos quedan pendientes de ampliar el
            sistema de capas.
          </p>
        </Panel>
      </div>
    </>
  );
}
