"use client";

import { useSyncExternalStore } from "react";
import loginStyles from "./AdminLogin.module.css";

const NEEDLE_ANIMATE = `<animateTransform attributeName="transform" attributeType="XML" type="rotate" dur="2.7s" repeatCount="indefinite" calcMode="spline" values="-135;135;-108;-105;-108" keyTimes="0;0.3667;0.8148;0.9259;1" keySplines="0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1;0.42 0 0.58 1"/>`;

const NEEDLE_LINE = `<line x1="0" y1="0" x2="0" y2="-355" stroke="#e4122f" stroke-width="5" stroke-linecap="round"/>`;

function subscribeReducedMotion(onStoreChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Tachómetro del mock de acceso administrativo (HTML de referencia). */
const GAUGE_MARKUP_BASE = `<svg aria-hidden="true" viewBox="-390 -390 780 780" xmlns="http://www.w3.org/2000/svg"><line x1="-261.6" y1="261.6" x2="-247.5" y2="247.5" stroke="#8a8a90" stroke-width="4"/><text x="-229.8" y="229.8" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">0</text><line x1="-285.1" y1="235.8" x2="-277.4" y2="229.5" stroke="#8a8a90" stroke-width="2"/><line x1="-306.0" y1="208.0" x2="-297.7" y2="202.4" stroke="#8a8a90" stroke-width="2"/><line x1="-324.2" y1="178.2" x2="-315.5" y2="173.4" stroke="#8a8a90" stroke-width="2"/><line x1="-339.6" y1="146.9" x2="-330.4" y2="143.0" stroke="#8a8a90" stroke-width="2"/><line x1="-351.9" y1="114.3" x2="-332.9" y2="108.2" stroke="#8a8a90" stroke-width="4"/><text x="-309.1" y="100.4" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">1</text><line x1="-361.1" y1="80.7" x2="-351.3" y2="78.5" stroke="#8a8a90" stroke-width="2"/><line x1="-367.1" y1="46.4" x2="-357.2" y2="45.1" stroke="#8a8a90" stroke-width="2"/><line x1="-369.8" y1="11.6" x2="-359.8" y2="11.3" stroke="#8a8a90" stroke-width="2"/><line x1="-369.3" y1="-23.2" x2="-359.3" y2="-22.6" stroke="#8a8a90" stroke-width="2"/><line x1="-365.4" y1="-57.9" x2="-345.7" y2="-54.8" stroke="#8a8a90" stroke-width="4"/><text x="-321.0" y="-50.8" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">2</text><line x1="-358.4" y1="-92.0" x2="-348.7" y2="-89.5" stroke="#8a8a90" stroke-width="2"/><line x1="-348.1" y1="-125.3" x2="-338.7" y2="-121.9" stroke="#8a8a90" stroke-width="2"/><line x1="-334.8" y1="-157.5" x2="-325.7" y2="-153.3" stroke="#8a8a90" stroke-width="2"/><line x1="-318.5" y1="-188.3" x2="-309.9" y2="-183.3" stroke="#8a8a90" stroke-width="2"/><line x1="-299.3" y1="-217.5" x2="-283.2" y2="-205.7" stroke="#8a8a90" stroke-width="4"/><text x="-262.9" y="-191.0" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">3</text><line x1="-277.5" y1="-244.7" x2="-270.0" y2="-238.1" stroke="#8a8a90" stroke-width="2"/><line x1="-253.3" y1="-269.7" x2="-246.4" y2="-262.4" stroke="#8a8a90" stroke-width="2"/><line x1="-226.8" y1="-292.4" x2="-220.6" y2="-284.5" stroke="#8a8a90" stroke-width="2"/><line x1="-198.3" y1="-312.4" x2="-192.9" y2="-304.0" stroke="#8a8a90" stroke-width="2"/><line x1="-168.0" y1="-329.7" x2="-158.9" y2="-311.9" stroke="#8a8a90" stroke-width="4"/><text x="-147.5" y="-289.6" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">4</text><line x1="-136.2" y1="-344.0" x2="-132.5" y2="-334.7" stroke="#8a8a90" stroke-width="2"/><line x1="-103.2" y1="-355.3" x2="-100.4" y2="-345.7" stroke="#8a8a90" stroke-width="2"/><line x1="-69.3" y1="-363.4" x2="-67.5" y2="-353.6" stroke="#8a8a90" stroke-width="2"/><line x1="-34.8" y1="-368.4" x2="-33.9" y2="-358.4" stroke="#8a8a90" stroke-width="2"/><line x1="0.0" y1="-370.0" x2="0.0" y2="-350.0" stroke="#8a8a90" stroke-width="4"/><text x="0.0" y="-325.0" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">5</text><line x1="34.8" y1="-368.4" x2="33.9" y2="-358.4" stroke="#8a8a90" stroke-width="2"/><line x1="69.3" y1="-363.4" x2="67.5" y2="-353.6" stroke="#8a8a90" stroke-width="2"/><line x1="103.2" y1="-355.3" x2="100.4" y2="-345.7" stroke="#8a8a90" stroke-width="2"/><line x1="136.2" y1="-344.0" x2="132.5" y2="-334.7" stroke="#8a8a90" stroke-width="2"/><line x1="168.0" y1="-329.7" x2="158.9" y2="-311.9" stroke="#8a8a90" stroke-width="4"/><text x="147.5" y="-289.6" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">6</text><line x1="198.3" y1="-312.4" x2="192.9" y2="-304.0" stroke="#8a8a90" stroke-width="2"/><line x1="226.8" y1="-292.4" x2="220.6" y2="-284.5" stroke="#8a8a90" stroke-width="2"/><line x1="253.3" y1="-269.7" x2="246.4" y2="-262.4" stroke="#8a8a90" stroke-width="2"/><line x1="277.5" y1="-244.7" x2="270.0" y2="-238.1" stroke="#8a8a90" stroke-width="2"/><line x1="299.3" y1="-217.5" x2="283.2" y2="-205.7" stroke="#8a8a90" stroke-width="4"/><text x="262.9" y="-191.0" fill="#fff" font-size="26" text-anchor="middle" dominant-baseline="central">7</text><line x1="318.5" y1="-188.3" x2="309.9" y2="-183.3" stroke="#8a8a90" stroke-width="2"/><line x1="334.8" y1="-157.5" x2="325.7" y2="-153.3" stroke="#8a8a90" stroke-width="2"/><line x1="348.1" y1="-125.3" x2="338.7" y2="-121.9" stroke="#8a8a90" stroke-width="2"/><line x1="358.4" y1="-92.0" x2="348.7" y2="-89.5" stroke="#8a8a90" stroke-width="2"/><line x1="365.4" y1="-57.9" x2="345.7" y2="-54.8" stroke="#e4122f" stroke-width="4"/><text x="321.0" y="-50.8" fill="#e4122f" font-size="26" text-anchor="middle" dominant-baseline="central">8</text><line x1="369.3" y1="-23.2" x2="359.3" y2="-22.6" stroke="#e4122f" stroke-width="2"/><line x1="369.8" y1="11.6" x2="359.8" y2="11.3" stroke="#e4122f" stroke-width="2"/><line x1="367.1" y1="46.4" x2="357.2" y2="45.1" stroke="#e4122f" stroke-width="2"/><line x1="361.1" y1="80.7" x2="351.3" y2="78.5" stroke="#e4122f" stroke-width="2"/><line x1="351.9" y1="114.3" x2="332.9" y2="108.2" stroke="#e4122f" stroke-width="4"/><text x="309.1" y="100.4" fill="#e4122f" font-size="26" text-anchor="middle" dominant-baseline="central">9</text><line x1="339.6" y1="146.9" x2="330.4" y2="143.0" stroke="#e4122f" stroke-width="2"/><line x1="324.2" y1="178.2" x2="315.5" y2="173.4" stroke="#e4122f" stroke-width="2"/><line x1="306.0" y1="208.0" x2="297.7" y2="202.4" stroke="#e4122f" stroke-width="2"/><line x1="285.1" y1="235.8" x2="277.4" y2="229.5" stroke="#e4122f" stroke-width="2"/><line x1="261.6" y1="261.6" x2="247.5" y2="247.5" stroke="#e4122f" stroke-width="4"/><text x="229.8" y="229.8" fill="#e4122f" font-size="26" text-anchor="middle" dominant-baseline="central">10</text>__NEEDLE__</svg>`;

function buildGaugeMarkup(reduceMotion: boolean) {
  const needle = reduceMotion
    ? `<g class="aguja" transform="rotate(-108)">${NEEDLE_LINE}</g>`
    : `<g class="aguja">${NEEDLE_ANIMATE}${NEEDLE_LINE}</g>`;
  return GAUGE_MARKUP_BASE.replace("__NEEDLE__", needle);
}

export function AdminLoginGauge() {
  const reduceMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false,
  );

  return (
    <div
      className={loginStyles.gaugeWrap}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: buildGaugeMarkup(reduceMotion) }}
    />
  );
}