import { act } from "react";
import { describe, expect, it } from "vite-plus/test";
import {
  Cloud,
  BrowserWindow,
  CDN,
  Database,
  HtmlLayers,
  LoadBalancer,
  MemoryCache,
  ReverseProxy,
  ServerRack,
} from "./infrastructure";
import { ProductPage } from "./page";
import { C, Chip, Edge, Fade, Hot, IsoBox, Plate, T } from "./primitives";
import { ConnectionPath, Packet } from "../../simulations/components/Packet";
import { click, render } from "../../test/test-utils";
import { useSim } from "../../store/simulationStore";

describe("illustration components", () => {
  it("renders every shared SVG primitive", () => {
    const { container } = render(
      <svg>
        <T x={1} y={2}>
          label
        </T>
        <Hot id="react" label="React">
          <circle r={4} />
        </Hot>
        <Fade show>
          <rect width={4} height={4} />
        </Fade>
        <IsoBox cx={10} cy={20} w={30} d={20} h={8} />
        <Plate x={0} y={0} w={40} h={40} title="Plate" />
        <Chip x={0} y={0} label="Chip" />
        <Edge a={[0, 0]} b={[20, 20]} />
      </svg>,
    );

    expect(container.querySelector("text")?.textContent).toBe("label");
    expect(container.querySelector('[aria-label="Inspect React"]')).not.toBeNull();
    expect(container.querySelector("polygon")).not.toBeNull();
    expect(container.querySelector("path")).not.toBeNull();
  });

  it("selects a hot region with pointer and keyboard input", () => {
    const { container } = render(
      <svg>
        <Hot id="react" label="React">
          <circle r={4} />
        </Hot>
      </svg>,
    );
    const hot = container.querySelector('[aria-label="Inspect React"]');

    click(hot);
    expect(useSim.getState().selected).toBe("react");

    useSim.getState().set({ selected: null });
    act(() => {
      hot?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(useSim.getState().selected).toBe("react");
  });

  it("renders each infrastructure illustration", () => {
    const { container } = render(
      <svg>
        <ServerRack x={0} y={0} active load={0.8} />
        <Database x={100} y={0} active />
        <CDN x={200} y={0} active />
        <LoadBalancer x={300} y={0} active pick={2} />
        <ReverseProxy x={400} y={0} active />
        <Cloud x={500} y={0} active />
        <MemoryCache x={600} y={0} active />
        <HtmlLayers x={700} y={0} built={1} />
        <BrowserWindow
          x={800}
          y={0}
          w={200}
          h={150}
          url="shop.example.test"
          title="Fixture"
          progress={0.5}
        >
          <text>Window content</text>
        </BrowserWindow>
      </svg>,
    );

    expect(container.querySelectorAll("g").length).toBeGreaterThan(20);
    expect(container.textContent).toContain("shop.example.test");
    expect(container.textContent).toContain("Window content");
  });

  it("tracks clicks before and after the product page hydrates", () => {
    const { container, rerender } = render(
      <svg>
        <ProductPage w={240} live={false} />
      </svg>,
    );
    const button = container.querySelector('[aria-label="Add to cart"]');

    click(button);
    expect(useSim.getState().ignored).toBe(1);
    expect(useSim.getState().cart).toBe(0);

    rerender(
      <svg>
        <ProductPage w={240} live />
      </svg>,
    );
    click(container.querySelector('[aria-label="Add to cart"]'));
    expect(useSim.getState().cart).toBe(1);
  });

  it("shows packets only while they are travelling or held at the destination", () => {
    const path: [number, number][] = [
      [0, 0],
      [100, 0],
    ];
    const { container, rerender } = render(
      <svg>
        <Packet path={path} f={0} type="html" label="HTML" />
      </svg>,
    );
    expect(container.querySelector("svg")?.children).toHaveLength(0);

    rerender(
      <svg>
        <Packet path={path} f={0.5} type="html" label="HTML" />
      </svg>,
    );
    expect(container.textContent).toContain("HTML");

    rerender(
      <svg>
        <Packet path={path} f={1} type="html" hold />
      </svg>,
    );
    expect(container.querySelector("svg")?.children.length).toBeGreaterThan(0);
  });

  it("draws the connection path with background and flow strokes", () => {
    const { container } = render(
      <svg>
        <ConnectionPath
          path={[
            [0, 0],
            [100, 40],
          ]}
          color={C.accent}
          flow={20}
        />
      </svg>,
    );

    expect(container.querySelectorAll("path")).toHaveLength(2);
  });
});
