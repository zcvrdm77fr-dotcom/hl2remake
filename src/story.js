export const STORY = {
  intro: {speaker:'ALYX VANCE',line:"Gordon, look up. See the Citadel? Every train under it reports to Civil Protection. Barney left a transit pass on the east desk. We need the freight line before they seal the canals."},
  nightCall: {speaker:'BARNEY CALHOUN / LANDLINE',line:"Gordon? Good. Don't use this line twice out there. I've patched the lab speaker into your suit. When the headcrabs wake up, they'll hear the speaker first. Pulse beside it if you need another distraction."},
  coilRouted: {speaker:'ALYX VANCE',line:"The zombie's going for Barney's speaker. The generator is east of you, Gordon. Move!"},
  warning: {speaker:'BARNEY CALHOUN',line:"That pass has my old unit number on it. If anyone asks, you're here to fix the turnstile. You might want to put the crowbar away for that part."},
  card: {speaker:'ALYX VANCE',line:"Blue field ahead. Follow the cable to the orange cell on this side. Select the gravity gun and pull the cell out of its socket."},
  fieldDown: {speaker:'ALYX VANCE',line:"Got it. Their cameras can still see the platform, so keep moving. The coolant coil is on a low bench in the confiscation lab."},
  breach: {speaker:'OVERWATCH DISPATCH',line:"Attention, ground units. Containment failure in evidence storage. Freeman is inside the perimeter. Seal the surface exits."},
  coil: {speaker:'ALYX VANCE',line:"Those were headcrab canisters. Get the coil to the generator on the east side. I'll keep the lift controller awake."},
  power: {speaker:'ALYX VANCE',line:"I've got lights on the freight level. There's a prisoner train on the boards downstairs. If we find its wagon list and its transfer order, Barney can intercept it at the junction."},
  liftStart: {speaker:'BARNEY CALHOUN',line:"I'll meet that transport at the points. Somewhere down there is a terminal that still takes orders from an actual keyboard. That's what I'm counting on, anyway."},
  freightArrival: {speaker:'ALYX VANCE',line:"Welcome to the goods yard. The fuse locker is on the east side. The shaft terminal behind you has the transfer order. The west freight desk has the wagon list."},
  fuseFound: {speaker:'ALYX VANCE',line:"That'll fit. Take the fuse to the pump desk. The service track is behind a flood door, and it won't move under pressure."},
  pumpStarted: {speaker:'OVERWATCH DISPATCH',line:"Unauthorized pump restart. Containment personnel to drainage. All prisoner movements remain on schedule."},
  valveClosed: {speaker:'BARNEY CALHOUN',line:"The track's clear. Your tram is ready. If you've got both records, send them from the amber desk before you board. I need the right wagon."},
  pistolFound: {speaker:'BARNEY CALHOUN',line:"A nine-millimeter. Somebody at the checkpoint is going to have a very awkward inventory inspection."},
  shaftLog: {speaker:'COMBINE TRANSFER ORDER',line:"Transfer C17-61. Depart via Canal Junction. Contents classified. Cross-reference the freight manifest for individual wagon numbers."},
  freightLog: {speaker:'RESISTANCE / COPIED MANIFEST',line:"Wagon six. Twenty-three passengers behind a welded door. No guards on board. Get the order and this list to Barney before the junction."},
  tramStarted: {speaker:'OVERWATCH DISPATCH',line:"Unscheduled service car on canal approach. Protection teams, report to the junction."},
  broadcast: {speaker:'BARNEY CALHOUN',line:"Wagon six, got it. Throwing the points now. Alyx, get those people a ladder. It's a long way down from a boxcar."},
  boarding: {speaker:'ALYX VANCE',line:"The prisoner car is on our siding. Your tram has a clear run to the canals. See you on the other side, Gordon."},
  ridgeEnding: {speaker:'BARNEY CALHOUN',line:"Twenty-one, twenty-two… twenty-three. That's everybody. Gordon, you just made a whole trainload of people very hard to find."},
  ending: {speaker:'ALYX VANCE',line:"You're clear, Gordon. I can see the prisoner transport on the other track. It's still heading for the Citadel."}
};

export const OBJECTIVES = [
  ['Find Barney’s transit pass','Search the Civil Protection desk on the east side.'],
  ['Cross the checkpoint','Scan the transit pass at the bulkhead.'],
  ['Recover the coolant coil','Search the confiscation lab beyond the Combine field.'],
  ['Power the freight lift','Fit the coil at the generator east of the containment cage.'],
  ['Take the freight lift','Use the lift panel beyond the lab.'],
  ['Enter the City 17 goods yard','Leave the lift and follow the tracks.'],
  ['Find the spare fuse','Open the east freight locker.'],
  ['Restart the canal pumps','Install the fuse at the pump desk.'],
  ['Release the flood door','Close the manual pressure valve in drainage.'],
  ['Take the canal tram','Board at dispatch, or send both prisoner records to Barney first.'],
  ['Escape City 17','Stay aboard the service tram.']
];
