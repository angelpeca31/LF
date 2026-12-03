export interface AvatarStyle {
  skin: string;
  hair: string;
  shirt: string;
  hairstyle: "short" | "wave";
  accessory: boolean;
}
export const initialAvatar: AvatarStyle = {
  skin: "#EAB38B",
  hair: "#302A36",
  shirt: "#55566E",
  hairstyle: "wave",
  accessory: false,
};
export function Avatar({
  style = initialAvatar,
  sleeping = false,
}: {
  style?: AvatarStyle;
  sleeping?: boolean;
}) {
  return (
    <svg
      className="character-svg"
      role="img"
      aria-label={
        sleeping
          ? "Avatar ilustrado en descanso"
          : "Avatar vectorial de demostración"
      }
      viewBox="0 0 260 360"
    >
      <ellipse cx="130" cy="342" rx="68" ry="9" fill="#DCD5EE" />
      <g data-layer="legs">
        <path d="m94 215-7 114h34l11-91 9 91h34l-9-114Z" fill="#34394F" />
        <path
          d="m87 323-8 14q-2 7 9 7h34v-21m18 0v21h38q7-3 0-11l-7-10"
          fill="#FAFAFF"
          stroke="#D8D8E8"
          strokeWidth="2"
        />
      </g>
      <g data-layer="body" fill={style.skin}>
        <path d="M83 127q-21 6-26 40l-8 59q2 13 13 10l14-57 14-24Zm94 0q21 6 26 40l8 59q-2 13-13 10l-14-57-14-24Z" />
        <path d="M113 99h34v39h-34Z" />
      </g>
      <g data-layer="clothes">
        <path
          d="m109 118-26 8-12 41 20 9 3 43q36 13 72 0l3-43 20-9-12-41-27-8q-20 21-41 0Z"
          fill={style.shirt}
        />
        <path
          d="M106 124q24 20 48 0"
          fill="none"
          stroke="#ffffff45"
          strokeWidth="3"
        />
        <path d="m110 166 10 5 23-10-22 15q-5 2-11-10" fill="#ffffffcc" />
      </g>
      <g data-layer="face">
        <ellipse cx="130" cy="71" rx="38" ry="44" fill={style.skin} />
        <ellipse cx="92" cy="76" rx="6" ry="10" fill={style.skin} />
        <ellipse cx="168" cy="76" rx="6" ry="10" fill={style.skin} />
        <path
          d="m128 75-3 14h8"
          fill="none"
          stroke="#B67D66"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {sleeping ? (
          <path
            d="M107 72q6 5 12 0m23 0q6 5 12 0"
            fill="none"
            stroke="#302A36"
            strokeWidth="3"
            strokeLinecap="round"
          />
        ) : (
          <g fill="#302A36">
            <ellipse cx="112" cy="73" rx="3" ry="5" />
            <ellipse cx="148" cy="73" rx="3" ry="5" />
            <path
              d="M104 61q8-5 16-1m20 0q8-4 16 1"
              fill="none"
              stroke="#302A36"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        )}
        <path
          d="M119 96q12 9 23-1"
          fill="none"
          stroke="#8F5C53"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
      <g data-layer="hair" fill={style.hair}>
        {style.hairstyle === "wave" ? (
          <path d="M94 76q-17-13-8-32-9-13 10-23 4-19 24-14 24-15 37 3 23 0 21 22 13 15-8 43l-6-28q-26 10-36-11-5 20-29 20Z" />
        ) : (
          <path d="M93 77q-9-25 0-44Q101 8 131 12q33 0 38 26l-3 37-9-27q-24 5-52 0Z" />
        )}
      </g>
      {style.accessory && (
        <g data-layer="accessory" stroke="#E6E1FF" strokeWidth="3" fill="none">
          <rect x="101" y="65" width="24" height="17" rx="6" />
          <rect x="135" y="65" width="24" height="17" rx="6" />
          <path d="M125 71h10" />
        </g>
      )}
    </svg>
  );
}
