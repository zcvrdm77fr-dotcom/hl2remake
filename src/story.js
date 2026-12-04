export const STORY = {
  intro: {
    speaker: 'CONTROL / AINO',
    line: "Maintenance? It's Aino. My brother Olli clocked out at 04:17. It's only 03:40. His keycard is still on the east desk. Your suit pulse can find its transponder."
  },
  nightCall: {
    speaker: 'OLLI / NIGHT LINE',
    line: "Hear the tank wagons? I used to count them until Aino picked up. I left the west lab speaker patched into this line. When the coil comes loose, it’ll ring over there. A suit pulse beside the speaker will ring it again."
  },
  coilRouted: {
    speaker: 'AINO / RADIO',
    line: "Look at its head. It's following the ringing. The generator is on the other side. Go while Olli has its ear."
  },
  warning: {
    speaker: 'DR. LEHTO / RECORDED MESSAGE',
    line: "This is Lehto. Yesterday I unplugged the tram radio. This morning it played my instructions back to me, in my own voice. I haven't given those instructions yet."
  },
  card: {
    speaker: 'CONTROL / AINO',
    line: "That was Olli's card. Look at the photo: there's a notch where he tried to open a bottle with it. He still owes me that drink."
  },
  breach: {
    speaker: 'FACILITY ANNOUNCEMENT',
    line: "Chamber pressure lost. Dispatch timestamp: tomorrow, 04:17. Repeating an earlier instruction. Repeating an earlier instruction."
  },
  coil: {
    speaker: 'DR. LEHTO / RECORDED MESSAGE',
    line: "The echo turns solid when it hears the relay. Your suit pulse knocks it out of step for a moment. Get the coil to the generator."
  },
  power: {
    speaker: 'CONTROL / AINO',
    line: "I can see the lift again. Below it are two recorders on separate circuits. If Olli made a call, each one caught half of it."
  },
  liftStart: {
    speaker: 'AINO / RADIO',
    line: "I'm putting my headset against the lift cables. There. Three knocks, a pause, two knocks. That's how he used to wake me without waking Dad."
  },
  freightArrival: {
    speaker: 'AINO / RADIO',
    line: "Find the fuse by the east locker. The shaft recorder is behind you. The second recorder is on the west wall of this hall."
  },
  fuseFound: {
    speaker: 'AINO / RADIO',
    line: "There's a bloody thumbprint under the fuse clip. Someone pulled that fuse from the inside. Take it to the pump desk."
  },
  pumpStarted: {
    speaker: 'DR. LEHTO? / RADIO',
    line: "Aino? I did pull it. The pumps carry sound all the way to the ridge. If dispatch hears my voice again it'll wave the next shift through."
  },
  valveClosed: {
    speaker: 'AINO / RADIO',
    line: "The valve is shut. The tram can take you out. If you have both tapes, the amber desk beside dispatch can send his warning up the ridge first."
  },
  pistolFound: {
    speaker: 'AINO / RADIO',
    line: "That's the watchman's pistol. He logged one round fired. The dent in the ceiling tells you where it went."
  },
  shaftLog: {
    speaker: 'NIGHT MAINTENANCE / RECORDING',
    line: "Shaft tape, 04:16. A man's voice counts three knocks, then two. 'Aino, if dispatch says the track is clear, ask it what I owe you.' The rest is motor noise."
  },
  freightLog: {
    speaker: 'FREIGHT TECHNICIAN / RECORDING',
    line: "Freight tape, 04:17. 'A drink,' says a voice. 'I owe you a drink. Keep the next shift off that tram.' Across both tapes the knocks form one continuous call."
  },
  tramStarted: {
    speaker: 'UNKNOWN TRANSMISSION',
    line: "Ridge Control to outbound tram. We are holding the morning shift at the barrier. Confirm the line is clear."
  },
  broadcast: {
    speaker: 'RIDGE CONTROL / LIVE',
    line: 'Both tracks line up. I hear him. Barrier down. The morning bus is turning round. Tell your brother his first drink is on us.'
  },
  boarding: {
    speaker: 'RIDGE CONTROL / LIVE',
    line: 'Outbound car, your lamps just cleared the platform. Keep your receiver open. Aino is on the other end.'
  },
  ridgeEnding: {
    speaker: 'AINO / RADIO',
    line: "They stopped the shift. I can see the bus climbing back up the ridge. On the other channel a bottle cap hits the floor. Just once. Then it's quiet."
  },
  ending: {
    speaker: 'AINO / RADIO',
    line: "I can see your headlamp at the cutting. The barrier just went up. Someone used my voice to clear the line. I had my hand off the switch."
  }
};

export const OBJECTIVES = [
  ['Find the security keycard', 'Search the desk on the east side.'],
  ['Unlock the service door', 'Use the card reader.'],
  ['Retrieve the coolant coil', 'Search the test chamber maintenance level.'],
  ['Restore backup power', 'Activate the generator beside the reactor.'],
  ['Call the maintenance lift', 'Use the lift control panel.'],
  ['Reach the freight level', 'Leave the lift and enter the freight hall.'],
  ['Find a replacement fuse', 'Search the loading bay tool cabinet.'],
  ['Restart the coolant pumps', 'Install the fuse at the pump control panel.'],
  ['Close the pressure valve', 'Turn the manual valve in the pump gallery.'],
  ['Start the service tram', 'Board at dispatch, or send both tapes from the amber desk.'],
  ['Escape through the service tunnel', 'Stay aboard the tram.']
];
