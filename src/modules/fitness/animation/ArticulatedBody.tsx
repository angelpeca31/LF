import { useId } from "react";
import type { AvatarStyle } from "../../../shared/components/Avatar";
import { endpoint, joints, inverseArm, type Pose, type Pilot } from "./pilots";
import { Dumbbell } from "./Equipment";
import { ExerciseEquipment } from "./ExerciseEquipment";
import { MuscleHighlight } from "./MuscleHighlight";
import { WallPushBody } from "./WallPushBody";
function contour(length: number, width: number) {
  return `M${-width / 2} 0 Q${-width * 0.68} ${length * 0.2} ${-width * 0.34} ${length * 0.72} Q${-width * 0.35} ${length} 0 ${length} Q${width * 0.35} ${length} ${width * 0.34} ${length * 0.72} Q${width * 0.68} ${length * 0.2} ${width / 2} 0Z`;
}
export function ArticulatedBody({
  pose,
  pilot,
  avatar,
  highlight,
  mirrored,
  arrows,
  secondaryMuscles = [],
  frame = "0 0 380 400",
  equipmentLayer,
  handEquipment,
}: {
  pose: Pose;
  pilot: Pilot;
  avatar: AvatarStyle;
  highlight: boolean;
  mirrored: boolean;
  arrows: boolean;
  secondaryMuscles?: string[];
  frame?: string;
  equipmentLayer?: React.ReactNode;
  handEquipment?: "both" | "near" | "none";
}) {
  const uid = useId().replace(/:/g, "");
  if (pilot.id === "wall-push")
    return (
      <WallPushBody
        pose={pose}
        avatar={avatar}
        highlight={highlight}
        frame={frame}
      />
    );
  const j = joints(pose, pilot.id);
  const head = endpoint(
    endpoint(j.hip, 84, pose.torso),
    30,
    pose.headAngle ?? pose.torso,
  );
  const muscle = (name: string, children: React.ReactNode) => (
    <MuscleHighlight
      name={name}
      primary={pilot.muscles}
      secondary={secondaryMuscles}
      enabled={highlight}
    >
      {children}
    </MuscleHighlight>
  );
  const leg = (offset: number, far: boolean) => (
    <g
      data-part={far ? "far-leg" : "near-leg"}
      transform={`translate(${j.hip.x + offset} ${j.hip.y}) rotate(${-(far ? (pose.farThigh ?? pose.thigh) : pose.thigh)})`}
      opacity={far ? 0.65 : 1}
    >
      <path
        data-part="thigh"
        d={contour(64, 25)}
        fill={`url(#${uid}-shorts)`}
      />
      {muscle("Cuádriceps", <path d="M-7 16q-3 22 6 35q7-23 1-35Z" />)}
      {muscle("Isquiotibiales", <path d="M5 15q8 17 0 36l-2-28Z" />)}
      <g
        transform={`translate(0 64) rotate(${far ? (pose.farThigh ?? pose.thigh) - (pose.farShin ?? pose.shin) : pose.thigh - pose.shin})`}
      >
        <ellipse rx="7" ry="5" fill={avatar.skin} />
        <path data-part="lower-leg" d={contour(56, 18)} fill={avatar.skin} />
        <path d="M-5 47h11v9H-5Z" fill="#f3f1fa" />
        <path
          d="M5 8q6 22-1 39"
          stroke="#7f4b3c"
          opacity=".12"
          strokeWidth="4"
          fill="none"
        />
        <g
          transform={`translate(0 56) rotate(${far ? (pose.farShin ?? pose.shin) : pose.shin}) translate(24 0) rotate(${pose.heelLift ?? 0}) translate(-24 0)`}
        >
          <path
            data-part="foot"
            d="M-8-3H7q7 5 20 7q5 8-3 9H-9Z"
            fill="#fcfbff"
            stroke="#b8b7cb"
            strokeWidth="1.5"
          />
          <path d="M-8 9H25" stroke="#ada5c6" strokeWidth="2" />
        </g>
      </g>
    </g>
  );
  const arm = (far: boolean) => {
    let upper = j.upper,
      fore = j.fore;
    if (far && (pilot.id === "row" || pilot.id === "triceps-kickback")) {
      [upper, fore] = inverseArm(
        { x: j.shoulder.x - 9, y: j.shoulder.y },
        { x: 275, y: 241 },
      );
    }
    if (far && pilot.id === "raise") {
      upper = -pose.upper;
      fore = -pose.fore;
    }
    if (far && pilot.id === "wall-push")
      [upper, fore] = inverseArm(
        { x: j.shoulder.x - 9, y: j.shoulder.y },
        { x: 270, y: 170 },
      );
    return (
      <g
        data-part={far ? "far-arm" : "near-arm"}
        transform={`translate(${j.shoulder.x + (far ? -9 : 0)} ${j.shoulder.y}) rotate(${-upper})`}
        opacity={far ? 0.72 : 1}
      >
        <path data-part="upper-arm" d={contour(44, 20)} fill={avatar.skin} />
        <path
          d="M6 15q4 15-1 23"
          fill="none"
          stroke="#764b40"
          strokeOpacity=".1"
          strokeWidth="3"
        />
        <path d="M-10 0Q0-7 10 0L10 12Q0 17-10 12Z" fill={avatar.shirt} />
        {muscle("Bíceps", <ellipse cy="27" rx="6" ry="12" />)}
        {muscle("Tríceps", <path d="M-7 15q-5 18 1 23l3-20Z" />)}
        <g transform={`translate(0 44) rotate(${upper - fore})`}>
          <ellipse rx="6" ry="5" fill={avatar.skin} />
          <path data-part="forearm" d={contour(42, 15)} fill={avatar.skin} />
          <path
            d="M4 7q2 18-1 28"
            stroke="#82533e"
            opacity=".12"
            strokeWidth="3"
            fill="none"
          />
          <g transform="translate(0 42)">
            <path
              data-part="hand"
              d="M-5-3q-7 3-5 9l5 8q8 3 10-4l1-10q-2-6-5-3Z"
              fill={avatar.skin}
            />
            {(
              handEquipment
                ? handEquipment === "both" || (handEquipment === "near" && !far)
                : pilot.equipment === "dumbbell" ||
                  (pilot.equipment === "bench" && !far)
            ) ? (
              <Dumbbell />
            ) : null}
            {avatar.accessory && !far && (
              <rect x="-8" y="-6" width="16" height="5" rx="2" fill="#7540c4" />
            )}
          </g>
        </g>
      </g>
    );
  };
  return (
    <svg
      className="articulated-stage"
      viewBox={frame}
      role="img"
      aria-label={`${pilot.name}: ilustración lateral`}
    >
      <defs>
        <linearGradient id={`${uid}-shirt`}>
          <stop stopColor={avatar.shirt} />
          <stop offset="1" stopColor={avatar.shirt} stopOpacity=".78" />
        </linearGradient>
        <linearGradient id={`${uid}-shorts`}>
          <stop stopColor="#30364f" />
          <stop offset="1" stopColor="#555c78" />
        </linearGradient>
        <marker
          id={`${uid}-arrow`}
          markerWidth="7"
          markerHeight="7"
          refX="5"
          refY="3"
          orient="auto"
        >
          <path d="M0 0 6 3 0 6" fill="#934bdb" />
        </marker>
      </defs>
      <ellipse
        cx="190"
        cy="364"
        rx="145"
        ry="10"
        fill="#c8b8e5"
        opacity=".25"
      />
      <g transform={mirrored ? "translate(380 0) scale(-1 1)" : undefined}>
        {equipmentLayer ?? <ExerciseEquipment kind={pilot.equipment} />}
        {leg(-9, true)}
        {arm(true)}
        <g
          data-part="torso"
          transform={`translate(${j.hip.x} ${j.hip.y}) rotate(${-pose.torso}) scale(${pilot.id === "bridge" || pilot.id === "press" ? -1 : 1} 1)`}
        >
          <path
            d={`M-16 0Q${-23 - (pose.lumbarArch ?? 0)} 30-26 69Q-24 85-14 85H14Q24 85 26 69Q23 30 16 0Z`}
            fill={`url(#${uid}-shirt)`}
          />
          <path
            d="M-14 5Q-17 42-19 64"
            stroke="#fff"
            strokeOpacity=".12"
            strokeWidth="5"
            fill="none"
          />
          {muscle("Pecho", <path d="M2 53q12-5 20 4l-3 16q-8 3-17 0Z" />)}
          {muscle("Espalda", <path d="M-21 48q12-7 18 0v26q-13 5-16-4Z" />)}
          {muscle("Abdomen", <path d="M5 15q12 9 12 26L3 44Z" />)}
          {muscle("Glúteos", <ellipse cy="6" rx="16" ry="11" />)}
          <path d="M-6 78v15H6V78" fill={avatar.skin} />
          <path
            d="M-13 78q13-8 26 0"
            fill="none"
            stroke="#252b42"
            strokeOpacity=".4"
            strokeWidth="3"
          />
          <path d="M8 62l4-6 4 6-4 6Z" fill="#f5f2ff" fillOpacity=".75" />
        </g>
        {leg(7, false)}
        <g
          data-part="head"
          transform={`translate(${head.x} ${head.y}) rotate(${pose.headAngle ?? 180 - pose.torso}) scale(.82)`}
        >
          <path
            d="M-15-13Q-24 7-13 20L0 26 13 17 17-8Q9-25-7-23Z"
            fill={avatar.skin}
          />
          <path
            d="M-17-9Q-23-27-3-29Q19-28 18-7l-7-3-1-9Q-3-9-17-9Z"
            fill={avatar.hair}
          />
          {avatar.hairstyle === "wave" && (
            <path
              d="M-17-20q-8-14 8-12q10-13 19 0q18-3 11 15q-11-13-21-3Z"
              fill={avatar.hair}
            />
          )}
          <path
            d="M10-3l9 8-7 3"
            fill={avatar.skin}
            stroke="#9e6550"
            strokeOpacity=".35"
          />
          <ellipse cx="9" cy="-2" rx="2" ry="2.5" fill="#393344" />
          <path
            d="M5-8h7m-6 22q5 2 9-2"
            fill="none"
            stroke="#67443d"
            strokeWidth="1.5"
          />
          <ellipse
            cx="-9"
            cy="7"
            rx="4"
            ry="6"
            fill={avatar.skin}
            stroke="#9e6550"
            strokeOpacity=".25"
          />
        </g>
        {muscle(
          "Hombros",
          <ellipse
            cx={j.shoulder.x + 5}
            cy={j.shoulder.y + 6}
            rx="14"
            ry="12"
          />,
        )}
        {arm(false)}
        {arrows && (
          <path
            d={
              pilot.id === "squat"
                ? "M305 209q22 52-4 89"
                : pilot.id === "pushup"
                  ? "M313 246v58"
                  : pilot.id === "row"
                    ? "M236 286q-47-5-47-52"
                    : "M273 215q48-42 10-87"
            }
            fill="none"
            stroke="#934bdb"
            strokeWidth="3"
            strokeDasharray="5 4"
            markerEnd={`url(#${uid}-arrow)`}
          />
        )}
      </g>
    </svg>
  );
}
