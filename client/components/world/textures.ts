"use client";

import { useEffect, useState } from "react";
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three";
import { MOOR_TEXT } from "@/lib/worlds";

/** next/font hashes family names, so read the real one off the page. */
async function displayFont(size: number, style = "") {
  const family =
    getComputedStyle(document.documentElement).getPropertyValue("--font-fell").trim() || "Georgia, serif";
  const font = `${style} ${size}px ${family}`.trim();
  await document.fonts.load(font, "Semantica").catch(() => []);
  return font;
}

function finish(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

async function drawWord(word: string) {
  const font = await displayFont(420);
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 560;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const width = ctx.measureText(word).width;
  const fit = Math.min(1.25, (canvas.width - 60) / width);
  ctx.setTransform(fit, 0, 0, fit, canvas.width / 2, 420);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  ctx.lineWidth = 11;
  ctx.strokeStyle = "#00ff00";
  ctx.strokeText(word, 0, 0);
  ctx.fillStyle = "#00ff00";
  ctx.fillText(word, 0, 0);
  ctx.fillStyle = "#ff0000";
  ctx.fillText(word, 0, 0);
  return finish(canvas);
}

/**
 * Eight rows of the passage. Red holds the plain words, green the words that
 * carry feeling, blue a soft bar behind them.
 */
async function drawPassage() {
  const ROWS = 8;
  const font = await displayFont(92);
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = font;
  ctx.globalCompositeOperation = "lighter";
  ctx.textBaseline = "alphabetic";

  const words = MOOR_TEXT.split(" ");
  const rowHeight = canvas.height / ROWS;
  let i = 0;
  for (let row = 0; row < ROWS; row += 1) {
    let x = 0;
    const line: { text: string; felt: boolean; width: number }[] = [];
    while (true) {
      const raw = words[i % words.length];
      const text = raw.replaceAll("*", "");
      const width = ctx.measureText(`${text} `).width;
      if (x + width > canvas.width) break;
      line.push({ text, felt: raw.includes("*"), width });
      x += width;
      i += 1;
    }
    // Justify the row so it tiles sideways without a hole.
    const gap = (canvas.width - x) / line.length;
    let at = gap / 2;
    const y = rowHeight * row + rowHeight * 0.74;
    for (const word of line) {
      if (word.felt) {
        ctx.fillStyle = "#0000ff";
        ctx.fillRect(at - 10, y - 74, word.width - 2, 100);
      }
      ctx.fillStyle = word.felt ? "#00ff00" : "#ff0000";
      ctx.fillText(word.text, at, y);
      at += word.width + gap;
    }
  }
  const texture = finish(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}

function useDrawn(draw: () => Promise<CanvasTexture>) {
  const [texture, setTexture] = useState<CanvasTexture | null>(null);
  useEffect(() => {
    let live = true;
    let made: CanvasTexture | null = null;
    void draw().then((next) => {
      made = next;
      if (live) setTexture(next);
      else next.dispose();
    });
    return () => {
      live = false;
      made?.dispose();
    };
  }, [draw]);
  return texture;
}

const drawSemantica = () => drawWord("Semantica");
export const useTitleTexture = () => useDrawn(drawSemantica);
export const usePassageTexture = () => useDrawn(drawPassage);
