import { ExerciseAvatar } from "./ExerciseAvatar";
import { sessionMotions } from "./sessionMotions";
import CatalogIllustration from "./CatalogIllustration";
export default function StaticExerciseResource({ id }: { id: string }) {
  const motion = sessionMotions.find((m) => m.id === id);
  return motion ? (
    <ExerciseAvatar motion={motion} progress={0.5} />
  ) : (
    <CatalogIllustration id={id} />
  );
}
