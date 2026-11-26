(function (root) {
  'use strict';

  const UINT32_RANGE = 0x100000000;

  function randomUint32(cryptoObject = root.crypto) {
    if (!cryptoObject || typeof cryptoObject.getRandomValues !== 'function') {
      throw new Error('Secure browser randomness is unavailable. Open this app through its local launcher.');
    }
    const value = new Uint32Array(1);
    cryptoObject.getRandomValues(value);
    return value[0];
  }

  function randomInt(maxExclusive, cryptoObject = root.crypto) {
    if (!Number.isSafeInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > UINT32_RANGE) {
      throw new RangeError('Random range is outside the supported range.');
    }
    const limit = Math.floor(UINT32_RANGE / maxExclusive) * maxExclusive;
    let value;
    do { value = randomUint32(cryptoObject); } while (value >= limit);
    return value % maxExclusive;
  }

  function buildWheelSlots(participants, maxTickets = 250000, cryptoObject = root.crypto) {
    if (!Array.isArray(participants) || participants.length === 0) {
      throw new Error('Add at least one participant before building the wheel.');
    }

    let total = 0;
    for (const participant of participants) {
      if (!participant || !Number.isSafeInteger(participant.entries) || participant.entries < 1) {
        throw new Error('Each participant must have a positive whole-number entry count.');
      }
      total += participant.entries;
      if (!Number.isSafeInteger(total) || total > maxTickets) {
        throw new RangeError('This raffle supports up to ' + maxTickets.toLocaleString() + ' entries per draw.');
      }
    }

    // Give each participant a cryptographically random phase. Their tickets are
    // placed at equal intervals around the wheel, then all tickets are merged
    // by angular position. Thus duplicate tickets are distributed, not clumped.
    const placements = new Array(total);
    let cursor = 0;
    for (let participantIndex = 0; participantIndex < participants.length; participantIndex++) {
      const count = participants[participantIndex].entries;
      const phase = randomUint32(cryptoObject) / UINT32_RANGE;
      for (let entryIndex = 0; entryIndex < count; entryIndex++) {
        placements[cursor++] = {
          position: (entryIndex + phase) / count,
          participantIndex
        };
      }
    }

    placements.sort((a, b) => a.position - b.position || a.participantIndex - b.participantIndex);

    const slots = new Uint32Array(total);
    for (let i = 0; i < total; i++) slots[i] = placements[i].participantIndex;

    return { slots, total };
  }

  root.RaffleEngine = Object.freeze({ randomInt, buildWheelSlots });
})(globalThis);
