// X runs west to east. Z increases towards the guard. Service rooms
// use the same offset for their shell, set dressing, visitor and CCTV.
export const bayZ=-6.27;
export const extension=d=>d<0?-3.70:2.86;
export const portalZ=d=>bayZ+extension(d);
