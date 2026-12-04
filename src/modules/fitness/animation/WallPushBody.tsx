import { useId } from "react";
import type { AvatarStyle } from "../../../shared/components/Avatar";
import type { Pose } from "./pilots";
import { wallPushSurfaces } from "./wallPushRig";
import { MuscleHighlight } from "./MuscleHighlight";
export function WallPushBody({
  pose,
  avatar,
  highlight,
  frame,
}: {
  pose: Pose;
  avatar: AvatarStyle;
  highlight: boolean;
  frame: string;
}) {
  const uid = useId().replace(/:/g, ""),
    surface = wallPushSurfaces(pose);
  const path = (
    name: string,
    fill: string,
    extra: React.SVGProps<SVGPathElement> = {},
  ) => (
    <path
      data-wall-surface={name}
      d={surface.paths[name]}
      fill={fill}
      {...extra}
    />
  );
  const muscle = (name: string, shape: string) => (
    <MuscleHighlight
      name={name}
      primary={["Pecho"]}
      secondary={["Tríceps", "Hombros"]}
      enabled={highlight}
    >
      {path(shape, "inherit")}
    </MuscleHighlight>
  );
  const leg = (side: "far" | "near") => (
    <g opacity={side === "far" ? 0.8 : 1}>
      {path(side + "Leg", `url(#${uid}-skin)`)}
      {path(side + "Shorts", `url(#${uid}-shorts)`)}
      <g
        data-wall-foot={side}
        transform={`translate(${surface.rig[side].ankle.x} 350)`}
      >
        <path
          d="M-5-8H5L7 0Q14 2 24 5Q29 8 24 12H-8Q-10 5-5-8Z"
          fill="#fafaff"
          stroke="#d2d0dc"
          strokeWidth="1"
        />
        <path
          d="M-8 10H25M6 3l6 1m-9 2 6 1"
          fill="none"
          stroke="#b6adc8"
          strokeWidth="1.5"
        />
      </g>
    </g>
  );
  const arm = (side: "far" | "near") => (
    <g opacity={side === "far" ? 0.8 : 1}>
      {path(side + "Arm", `url(#${uid}-skin)`)}
      {path(side + "Sleeve", avatar.shirt)}
      {path(side + "ArmLight", "none", {
        stroke: "#fff",
        strokeOpacity: 0.16,
        strokeWidth: 2,
        strokeLinecap: "round",
      })}
      {highlight && muscle("Tríceps", side + "Triceps")}
      {highlight && muscle("Hombros", side + "Deltoid")}
      {path(side + "Palm", avatar.skin)}
      <path
        d="M266 153V163m2-9v9"
        fill="none"
        stroke="#855846"
        strokeOpacity=".25"
        strokeWidth=".7"
      />
      {avatar.accessory && side === "near" && (
        <path d="M259 170l6 2" stroke="#8054bb" strokeWidth="4" />
      )}
    </g>
  );
  return (
    <svg
      className="articulated-stage wall-push-stage"
      data-wall-rig="continuous"
      viewBox={frame}
      role="img"
      aria-label="Flexión en pared, vista lateral"
    >
      <defs>
        <linearGradient id={`${uid}-skin`} x1="0" x2="1">
          <stop stopColor={avatar.skin} />
          <stop offset=".65" stopColor={avatar.skin} />
          <stop offset="1" stopColor="#855e50" stopOpacity=".65" />
        </linearGradient>
        <linearGradient id={`${uid}-shirt`}>
          <stop stopColor={avatar.shirt} />
          <stop offset="1" stopColor={avatar.shirt} stopOpacity=".85" />
        </linearGradient>
        <linearGradient id={`${uid}-shorts`}>
          <stop stopColor="#30364f" />
          <stop offset="1" stopColor="#535c74" />
        </linearGradient>
        <radialGradient id={`${uid}-shadow`}>
          <stop stopColor="#c1b4d5" stopOpacity=".32" />
          <stop offset="1" stopColor="#c1b4d5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M135 363H301" stroke="#e0dce7" strokeWidth="1.2" />
      <ellipse cx="197" cy="363" rx="66" ry="8" fill={`url(#${uid}-shadow)`} />
      <g data-equipment="wall">
        <path d="M270 90H288V363H270Z" fill="#f0eef3" />
        <path d="M270 90V363" stroke="#c8bfd4" strokeWidth="1.2" />
      </g>
      {leg("far")}
      {arm("far")}
      {path("neck", avatar.skin)}
      {path("torso", `url(#${uid}-shirt)`)}
      {path("shirtLight", "none", {
        stroke: "#fff",
        strokeOpacity: 0.12,
        strokeWidth: 3,
        strokeLinecap: "round",
      })}
      {path("collar", "none", {
        stroke: "#22283e",
        strokeOpacity: 0.35,
        strokeWidth: 2,
      })}
      {path("hem", "none", {
        stroke: "#22283e",
        strokeOpacity: 0.25,
        strokeWidth: 1.2,
      })}
      {muscle("Pecho", "chest")}
      {leg("near")}
      <g data-wall-head transform={surface.headTransform}>
        <path
          d="M-12-14Q-19-5-14 9Q-12 20 0 21Q10 21 13 12L15 6 20 4 14-3 13-14Q0-24-12-14Z"
          fill={avatar.skin}
        />
        <path
          d="M-14 2Q-22-19-8-24Q9-30 16-15L13-7 8-13Q-2-7-11-13L-10 0Z"
          fill={avatar.hair}
        />
        {avatar.hairstyle === "wave" && (
          <path
            d="M-16-16q-7-13 7-12q8-11 15-1q17-4 14 12q-11-8-20-3Z"
            fill={avatar.hair}
          />
        )}
        <path
          d="M8-6l5 1m-5 17q4 2 6-1"
          stroke="#725149"
          strokeWidth="1.2"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M10-2v2"
          stroke="#302a36"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M-10 0q-6-4-5 4q1 7 6 5"
          fill={avatar.skin}
          stroke="#94634f"
          strokeOpacity=".3"
        />
        <path
          d="M-8 11q4 8 10 7"
          fill="none"
          stroke="#94634f"
          strokeOpacity=".13"
          strokeWidth="3"
        />
      </g>
      {arm("near")}
    </svg>
  );
}
