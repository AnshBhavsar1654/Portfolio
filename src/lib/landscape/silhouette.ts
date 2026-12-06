// Static silhouette of the landscape, shared by the WebGL fallback and journey chapters.
export const silhouette = {
  viewBox: "0 0 960 580",
  // Wide crop that keeps the summit and its rim light in frame.
  bandViewBox: "0 140 960 300",
  farRidge:
    "M0 326L92 296 178 310 264 274 345 292 430 262 505 278 567 209 588 185 611 203 641 167 657 163 674 174 698 202 732 185 748 176 770 203 796 204 866 232 960 268V580H0Z",
  rimEdge: "M532 249L567 209 588 185M618 192L641 167 657 163",
  contour:
    "M470 360Q570 315 655 340T820 355M495 395Q590 355 680 382T845 395M520 430Q620 398 710 422T870 432",
  nearRidge:
    "M0 342L108 386 226 426 368 468 492 496 632 486 764 432 882 362 960 328V580H0Z",
  frontRidge: "M0 404L142 446 296 492 454 530 622 522 778 468 960 392V580H0Z",
} as const;
