import { useDemo } from "../../../shared/demo";
import { ArticulatedBody } from "./ArticulatedBody";
import { catalogPose, catalogFrames, catalogPilot } from "./catalogPoses";
import { CatalogEquipment } from "./CatalogEquipment";
export default function CatalogIllustration({ id }: { id: string }) {
  const { avatar } = useDemo();
  return (
    <ArticulatedBody
      pose={catalogPose(id)}
      pilot={catalogPilot(id)}
      avatar={avatar}
      highlight={false}
      mirrored={false}
      arrows={false}
      frame={catalogFrames[id]}
      equipmentLayer={<CatalogEquipment id={id} />}
      handEquipment={
        ["lunge", "plank-forearms", "calf"].includes(id)
          ? "none"
          : ["row", "triceps-kickback"].includes(id)
            ? "near"
            : "both"
      }
    />
  );
}
