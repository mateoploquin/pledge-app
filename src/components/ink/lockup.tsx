import React from "react";
import { SvgXml } from "react-native-svg";
import { color } from "../../theme/tokens";

// Copied from assets/brand/steve-lockup-horizontal-dark.svg (the master; never
// redraw it). The fill is currentColor so the tint can change.
const XML = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1600 420\" role=\"img\" aria-label=\"Steve horizontal lockup dark\"><path d=\"M 50.000 265.000 H 500.000\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"square\"/><circle cx=\"275\" cy=\"160\" r=\"105\" fill=\"currentColor\"/><g fill=\"currentColor\" transform=\"translate(582.0000 288.0000) scale(0.229686 -0.229686)\"><path d=\"M258 -10Q209 -10 170.0 0.5Q131 11 103.5 29.5Q76 48 62.0 73.0Q48 98 48 128Q48 151 56.5 166.5Q65 182 81.0 190.0Q97 198 120 198Q121 133 136.5 88.5Q152 44 184.0 22.0Q216 0 265 0Q329 0 368.5 37.5Q408 75 408 148Q408 193 391.5 221.0Q375 249 338.5 271.5Q302 294 243 321Q212 336 179.5 353.5Q147 371 119.5 395.5Q92 420 75.5 455.5Q59 491 59 540Q59 600 85.0 641.0Q111 682 158.5 703.0Q206 724 270 724Q329 724 372.5 708.0Q416 692 440.5 666.0Q465 640 465 609Q465 580 443.0 563.5Q421 547 386 547Q386 630 359.0 672.0Q332 714 269 714Q231 714 202.0 698.5Q173 683 157.5 652.5Q142 622 142 576Q142 527 160.0 497.0Q178 467 214.5 445.5Q251 424 306 398Q356 375 398.5 350.0Q441 325 467.0 287.0Q493 249 493 187Q493 126 465.5 82.0Q438 38 385.5 14.0Q333 -10 258 -10Z\" transform=\"translate(0.000 0)\"/><path d=\"M160 0V10H173Q200 10 218.5 18.0Q237 26 246.0 42.0Q255 58 255 82V704H173Q123 704 93.0 692.0Q63 680 49.0 651.0Q35 622 32 572L30 539H20L26 714H587L593 539H583L581 572Q578 622 564.0 651.0Q550 680 520.5 692.0Q491 704 440 704H356V82Q356 58 365.0 42.0Q374 26 392.5 18.0Q411 10 438 10H451V0Z\" transform=\"translate(571.000 0)\"/><path d=\"M38 0V10H51Q78 10 96.5 18.0Q115 26 124.0 42.0Q133 58 133 82V636Q133 659 124.0 674.0Q115 689 96.5 696.5Q78 704 51 704H38V714H541L547 539H537L535 572Q532 622 518.0 651.0Q504 680 474.5 692.0Q445 704 394 704H234V379H485V369H234V10H419Q473 10 505.0 22.0Q537 34 551.5 63.0Q566 92 569 142L571 175H581L574 0Z\" transform=\"translate(1211.000 0)\"/><path d=\"M85 650Q78 671 69.0 682.5Q60 694 47.0 699.0Q34 704 13 704H0V714H275V704H251Q219 704 204.0 695.5Q189 687 189 666Q189 660 190.0 652.5Q191 645 193.5 637.0Q196 629 199 619L323 262Q332 237 339.5 214.0Q347 191 354.0 169.0Q361 147 366.5 127.0Q372 107 377 88Q385 114 394.0 143.5Q403 173 413.0 203.5Q423 234 432 262L546 611Q550 622 552.0 630.5Q554 639 555.5 647.0Q557 655 557 661Q557 685 541.0 694.5Q525 704 490 704H431V714H675V704H639Q620 704 607.0 697.0Q594 690 584.0 673.0Q574 656 564 627L357 0H314Z\" transform=\"translate(1861.000 0)\"/><path d=\"M38 0V10H51Q78 10 96.5 18.0Q115 26 124.0 42.0Q133 58 133 82V636Q133 659 124.0 674.0Q115 689 96.5 696.5Q78 704 51 704H38V714H541L547 539H537L535 572Q532 622 518.0 651.0Q504 680 474.5 692.0Q445 704 394 704H234V379H485V369H234V10H419Q473 10 505.0 22.0Q537 34 551.5 63.0Q566 92 569 142L571 175H581L574 0Z\" transform=\"translate(2563.000 0)\"/></g></svg>";

/** Where the sun sits in the lockup, in its 1600 x 420 viewBox. */
export const LOCKUP_SUN = { cx: 275, cy: 160, r: 105, viewWidth: 1600, viewHeight: 420 };
const XML_NO_SUN = XML.replace('<circle cx="275" cy="160" r="105" fill="currentColor"/>', "");

/**
 * The horizontal lockup, sun and wordmark, top left on the opener and Home.
 * `sun={false}` leaves the sun out: on the opener it lifts out of the logo
 * and becomes Max, the coach (owner, 20 Nov 2026).
 */
const Lockup: React.FC<{ width?: number; tint?: string; sun?: boolean }> = ({
  width = 130,
  tint = color.text,
  sun = true,
}) => (
  <SvgXml
    xml={sun ? XML : XML_NO_SUN}
    width={width}
    height={(width * 420) / 1600}
    color={tint}
    accessibilityRole="image"
    accessibilityLabel="Steve"
  />
);

export default Lockup;
