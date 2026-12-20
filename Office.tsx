import React from "react";
import { team, type Job } from "./core.ts";
const seats = [
  [330, 93],
  [182, 164],
  [481, 164],
  [323, 239],
  [655, 242],
];
export const palette = ["#7264d9", "#e67f44", "#21978d", "#dc6587", "#4781d3"];
export function Office({
  jobs,
  select,
}: {
  jobs: Job[];
  select: (i: number) => void;
}) {
  return (
    <svg
      viewBox="0 0 840 367"
      className="room"
      role="group"
      aria-label="Canlı ofis"
    >
      <defs>
        <pattern
          id="tile"
          width="104"
          height="50"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 25 52 0 104 25 52 50Z"
            stroke="#cad5e2"
            strokeWidth="1"
            fill="none"
          />
        </pattern>
        <g id="plant">
          <ellipse rx="23" ry="9" fill="#26395c22" />
          <path d="M-13 -21L-10 0 Q0 7 10 0L13 -21" fill="#c49271" />
          <ellipse cy="-21" rx="13" ry="6" fill="#845945" />
          {[-55, -25, 10, 42, 62].map((v, i) => (
            <ellipse
              key={v}
              transform={"translate(0 -20) rotate(" + v + ")"}
              cy={-14 - (i % 2) * 5}
              rx="6"
              ry={16 + (i % 2) * 6}
              fill={["#4e9181", "#33755d", "#72b193", "#398970", "#8dc8a4"][i]}
            />
          ))}
        </g>
        <g id="desk">
          <ellipse cx="2" cy="27" rx="83" ry="22" fill="#20366317" />
          <path
            d="M-61 -3v33l14 7V2M56 -19v37l-12 5v-36M-1 15v36l13-6V12"
            fill="#47526a"
          />
          <path d="M-73 -9L-11 23 72 -17V-7L-11 34 -73 1" fill="#aa795b" />
          <path
            d="M-73 -9L9 -48 72 -17-11 23Z"
            fill="#f4ce98"
            stroke="#dbaa74"
          />
          <path d="M-24 -13l22 -10 17 9 -23 11" fill="#586479" />
          <path d="M-7 -14v-27" stroke="#39445b" strokeWidth="6" />
          <path
            d="M-38 -44l56 -27v40L-38 -4Z"
            fill="#25334e"
            stroke="#56677e"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M-32 -39l44 -22M-32 -31l27 -13M-32 -24l36 -18"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path d="M-3 5l35 -17 -10 -5 -35 17Z" fill="#fff9ea" />
          <ellipse cx="43" cy="-24" rx="6" ry="4" fill="#fff" />
          <path d="M37 -24v10q6 5 12 0v-10" fill="#f5f6ff" />
          <g transform="translate(35,8)">
            <path
              d="M0 23v14m-17 4 17-5 15 4"
              stroke="#354054"
              strokeWidth="5"
            />
            <ellipse cy="12" rx="25" ry="12" fill="#394460" />
            <path d="M-18 7Q-22 -22 0 -22T20 7" fill="currentColor" />
            <circle cx="-5" cy="-30" r="14" fill="#eeb891" />
            <path
              d="M-19 -32q-5 -16 15 -16t13 24l-8 3 -5 -12Z"
              fill="#393249"
            />
            <rect
              x="0"
              y="-6"
              width="34"
              height="33"
              rx="9"
              transform="skewY(-19)"
              fill="#485875"
              stroke="#34455e"
              strokeWidth="2"
            />
          </g>
        </g>
      </defs>
      <path fill="#bdcbdd" d="M30 180 361 21 809 235v12L570 364H399L30 192Z" />
      <path id="floor" fill="#e5ebf2" d="M30 180 361 21 809 235 570 351H399Z" />
      <use href="#floor" fill="url(#tile)" style={{ fill: "url(#tile)" }} />
      <path d="M30 180v-49L307 0h54v21Z" fill="#c3d1e3" />
      <path d="M361 21V0h55l393 187v48Z" fill="#d2ddec" />
      {Array.from({ length: 5 }, (_, i) => (
        <path
          key={i}
          d={
            "M" + (444 + i * 66) + " " + (21 + i * 31.6) + "l58 28v31l-58 -28Z"
          }
          fill="#f6fcff"
          stroke="#b2c9de"
          strokeWidth="3"
        />
      ))}
      <use href="#plant" x="96" y="157" />
      <use href="#plant" x="550" y="129" />
      <use href="#plant" x="488" y="310" />
      {seats.map(([x, y], i) => {
        const active = jobs.some(
          (j) => (j.stage === 1 && j.owner === i) || (j.stage === 2 && i === 2),
        );
        return (
          <g
            key={x}
            transform={"translate(" + x + "," + y + ")"}
            onClick={() => select(i)}
            tabIndex={0}
            role="button"
            aria-label={team[i][0]}
            onKeyDown={(e) => e.key === "Enter" && select(i)}
            style={{ color: palette[i], cursor: "pointer" }}
          >
            <use href="#desk" />
            <rect
              x="-70"
              y="43"
              width="99"
              height="27"
              rx="13"
              fill={active ? "#177654" : "#fff"}
              stroke="#cad3e2"
            />
            <circle
              cx="-52"
              cy="56"
              r="4"
              fill={active ? "#8affbd" : "#a7b2c3"}
            />
            <text
              x="-15"
              y="61"
              fill={active ? "white" : "#303c57"}
              fontWeight="650"
              fontSize="14"
              textAnchor="middle"
            >
              {team[i][0]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
