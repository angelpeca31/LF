// Adaptador compatible: el catálogo maestro es la única fuente pública.
export {
  MasterExercises as ExerciseLibrary,
  compatibleMasterExercises as compatibleExercises,
} from "./masterExercises";
export type { MasterExercise as LibraryExercise } from "./masterExercises";
