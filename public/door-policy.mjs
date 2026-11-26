// Door leaf reaches 1.85m into the room; leave room for the visitor radius.
export const ENTRY_CLEARANCE=2.6;
export function clearOfDoorSwing(local){return local.v>2.5||Math.abs(local.u)>3;}
