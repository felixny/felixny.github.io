"use client";

import { useEffect, useRef, useState } from "react";
import type { DeviceRef } from "./deviceControls";
import { destinations } from "./destinations";

export function TravelDemo({ controls }: { controls?: DeviceRef }) {
  const [index, setIndex] = useState(0);
  const [back, setBack] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const selection = useRef({ index: 0, revision: 0, back: false });
  const city = destinations[index];

  function select(i: number) {
    selection.current = {
      index: i,
      revision: selection.current.revision + 1,
      back: false,
    };
    setIndex(i);
    setBack(false);
  }
  function flip() {
    selection.current.back = !selection.current.back;
    setBack(selection.current.back);
  }
  useEffect(() => {
    if (!controls) return;
    controls.current = {
      project: "travel",
      toggle: flip,
      select,
      current: () => selection.current,
    };
    return () => {
      controls.current = null;
    };
  }, [controls]);

  return (
    <div className="ah-demo ah-field-demo">
      <label>
        Destination{" "}
        <select value={index} onChange={(e) => select(Number(e.target.value))}>
          {destinations.map((d, i) => (
            <option key={d.slug} value={i}>
              {d.city}
            </option>
          ))}
        </select>
      </label>
      <button
        className="ah-postcard"
        onClick={flip}
        aria-label={back ? "Show postcard photo" : "Flip postcard"}
      >
        {back ? (
          <span>
            <strong>
              {city.city}, {city.country}
            </strong>
            <br />
            {city.note}
          </span>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={`/after-hours/travel/${city.slug}.webp`}
            alt={`Postcard from ${city.city}`}
          />
        )}
      </button>
      <button
        aria-pressed={saved.includes(index)}
        onClick={() =>
          setSaved((items) =>
            items.includes(index)
              ? items.filter((i) => i !== index)
              : [...items, index],
          )
        }
      >
        {saved.includes(index)
          ? "Remove from sample trip"
          : "Save to sample trip"}
      </button>
      <output>
        {saved.length
          ? "Sample trip · " +
            saved.map((i) => destinations[i].city).join(" → ")
          : "Your sample trip is empty."}
      </output>
    </div>
  );
}
