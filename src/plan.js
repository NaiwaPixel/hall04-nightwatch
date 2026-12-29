// X runs west to east. Z increases towards the guard. Service rooms
// use the same offset for their shell, set dressing, visitor and CCTV.
export const bayZ=-6.27;
export const extension=d=>d<0?-3.70:2.86;
export const portalZ=d=>bayZ+extension(d);
// A wall extends 0.19 behind its local face. Keep each adjoining room's
// backing inside the partition, away from the corridor plaster and signs.
export const corridorX=6,roomFaceX=corridorX+.22;
