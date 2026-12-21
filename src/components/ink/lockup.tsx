import React from "react";
import { SvgXml } from "react-native-svg";
import { color } from "../../theme/tokens";

// Copied from assets/brand/pledge-lockup-horizontal-dark.svg (the master; never
// redraw it). The fill is currentColor so the tint can change.
const XML = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1600 420\" role=\"img\" aria-label=\"Pledge horizontal lockup dark\"><path d=\"M 50.000 265.000 H 500.000\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\" stroke-linecap=\"square\"/><circle cx=\"275\" cy=\"160\" r=\"105\" fill=\"currentColor\"/><g fill=\"currentColor\" transform=\"translate(582.0000 288.0000) scale(0.229686 -0.229686)\"><path d=\"M38 0V10H51Q133 10 133 82V636Q133 704 51 704H38V714H319Q445 714 505.0 658.5Q565 603 565 505Q565 446 539.5 394.0Q514 342 455.0 310.0Q396 278 297 278H234V82Q234 10 316 10H329V0ZM287 288Q379 288 418.0 337.0Q457 386 457 501Q457 611 421.5 657.5Q386 704 302 704H234V288Z\" transform=\"translate(0.000 0)\"/><path d=\"M38 0V10H51Q133 10 133 82V636Q133 704 51 704H38V714H329V704H316Q234 704 234 632V10H419Q472 10 503.5 25.5Q535 41 550.0 79.0Q565 117 569 182L571 215H581L574 0Z\" transform=\"translate(631.000 0)\"/><path d=\"M38 0V10H51Q133 10 133 82V636Q133 704 51 704H38V714H541L547 539H537L535 572Q531 647 500.5 675.5Q470 704 394 704H234V379H485V369H234V10H419Q473 10 505.0 22.0Q537 34 551.5 63.0Q566 92 569 142L571 175H581L574 0Z\" transform=\"translate(1281.000 0)\"/><path d=\"M38 0V10H51Q133 10 133 82V636Q133 704 51 704H38V714H344Q499 714 584.5 621.0Q670 528 670 358Q670 249 633.5 168.5Q597 88 525.0 44.0Q453 0 344 0ZM321 10Q446 10 502.5 92.5Q559 175 559 358Q559 540 503.0 622.0Q447 704 322 704H234V10Z\" transform=\"translate(1931.000 0)\"/><path d=\"M401 -10Q285 -10 208.5 36.0Q132 82 94.5 164.5Q57 247 57 358Q57 466 94.0 548.5Q131 631 206.5 677.5Q282 724 397 724Q508 724 568.0 693.5Q628 663 628 615Q628 581 606.5 563.5Q585 546 535 542Q535 635 502.5 674.5Q470 714 393 714Q312 714 262.5 678.5Q213 643 190.5 564.5Q168 486 168 358Q168 229 193.0 150.5Q218 72 273.0 36.0Q328 0 417 0Q446 0 473.0 4.5Q500 9 521 15V252Q521 320 439 320H435V330H695V320H691Q652 320 637.0 302.0Q622 284 622 248V36Q572 13 519.0 1.5Q466 -10 401 -10Z\" transform=\"translate(2685.000 0)\"/><path d=\"M38 0V10H51Q133 10 133 82V636Q133 704 51 704H38V714H541L547 539H537L535 572Q531 647 500.5 675.5Q470 704 394 704H234V379H485V369H234V10H419Q473 10 505.0 22.0Q537 34 551.5 63.0Q566 92 569 142L571 175H581L574 0Z\" transform=\"translate(3426.000 0)\"/></g></svg>";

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
    accessibilityLabel="Pledge"
  />
);

export default Lockup;
