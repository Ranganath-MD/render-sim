import { useState } from "react";
import { useSim } from "../../store/simulationStore";
import { PRODUCT } from "../../data/document";
import { C, mix, T } from "./primitives";

function getClickStatus(live: boolean, cart: number, ignored: number) {
  if (live) {
    if (cart > 0) {
      return `React handled ${cart} click${cart > 1 ? "s" : ""}`;
    }
    return "Handler connected. Click it.";
  }
  if (ignored > 0) {
    return `${ignored} click${ignored > 1 ? "s" : ""}: nothing happened`;
  }
  return "Try clicking it now";
}

/** The rendered product page. When `live` is false the button is only pixels: no React handler. */
export function ProductPage({
  w,
  live,
  image = true,
  price = PRODUCT.price,
  flagPrice = false,
}: Readonly<{ w: number; live: boolean; image?: boolean; price?: string; flagPrice?: boolean }>) {
  const cart = useSim((s) => s.cart);
  const ignored = useSim((s) => s.ignored);
  const [clicks, setClicks] = useState(0);
  const press = () => {
    const s = useSim.getState();
    s.set(live ? { cart: s.cart + 1 } : { ignored: s.ignored + 1 });
    setClicks((c) => c + 1);
  };
  return (
    <g>
      <rect x={0} y={0} width={w} height={34} style={{ fill: mix(C.net, 10) }} />
      <T x={14} y={22} anchor="start" weight={600}>
        Shop
      </T>
      <T x={64} y={22} anchor="start" size={12} color={C.muted}>
        Shoes
      </T>
      <T x={w - 12} y={22} anchor="end" size={12} mono>{`cart ${cart}`}</T>
      <T x={14} y={64} anchor="start" size={22} weight={600}>
        {PRODUCT.name}
      </T>
      <g transform="translate(14 76)">
        <rect
          width={w - 28}
          height={104}
          rx={4}
          style={{ fill: mix(C.html, image ? 18 : 4), stroke: C.line }}
          strokeDasharray={image ? undefined : "5 5"}
        />
        {image ? (
          <g transform={`translate(${(w - 28) / 2 - 70} 24)`}>
            <path
              d="M4 52C0 30 10 14 24 12l18 16c14 10 34 10 56 14 24 4 36 10 36 22H20C10 64 6 60 4 52Z"
              style={{ fill: C.html }}
            />
            <path d="M6 66H134v7H10Z" style={{ fill: C.text }} opacity={0.6} />
            <path
              d="M46 30l-8 10M58 34l-8 11M70 37l-7 10"
              style={{ stroke: C.canvas }}
              strokeWidth={3}
            />
          </g>
        ) : (
          <T x={(w - 28) / 2} y={57} size={12} color={C.muted}>
            image still loading
          </T>
        )}
      </g>
      <rect
        x={10}
        y={188}
        width={120}
        height={24}
        rx={3}
        fill="none"
        style={{ stroke: flagPrice ? C.error : "transparent" }}
        strokeWidth={2}
      />
      <T x={14} y={206} anchor="start" size={17} mono>
        {price}
      </T>
      {flagPrice && (
        <T x={140} y={205} anchor="start" size={12} color={C.error}>
          mismatch
        </T>
      )}
      <g
        className="page-button"
        role="button"
        tabIndex={0}
        aria-label="Add to cart"
        onClick={press}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            press();
          }
        }}
      >
        <rect x={14} y={222} width={w - 28} height={38} rx={6} style={{ fill: C.accent }} />
        <T x={w / 2} y={246} size={15} weight={600} color="#0c1a15">
          Add to cart
        </T>
        {clicks > 0 && (
          <circle
            key={clicks}
            className="ripple"
            cx={w / 2}
            cy={241}
            r={16}
            fill="none"
            style={{ stroke: live ? C.accent : C.error }}
            strokeWidth={3}
          />
        )}
      </g>
      <T x={w / 2} y={280} size={12} color={live ? C.accent : C.muted}>
        {getClickStatus(live, cart, ignored)}
      </T>
    </g>
  );
}
