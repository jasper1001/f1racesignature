// The 2027 F1 calendar as announced by Formula 1 and the FIA on 16 Sep 2026
// (24 rounds, 10 Sprints). Transcribed from the published calendar graphic:
// https://www.formula1.com/en/latest/article/formula-1-reveals-calendar-for-2027-season-with-10-sprint-events.5J8ePLyjRuMyWEIDNUKgY4
//
// Only weekend dates are published, so: FirstPractice = first day of the
// weekend, Race = last day, Sprint (Sprint weekends only) = the middle day. No
// session times — the UI shows them as TBC. Circuit records match the Jolpica
// API so the live data can replace this file seamlessly once it publishes 2027.

import type { Race } from '../f1api.ts'

type Circuit = Race['Circuit']

const C = {
  bahrain: { circuitId: 'bahrain', circuitName: 'Bahrain International Circuit', Location: { locality: 'Sakhir', country: 'Bahrain' } },
  jeddah: { circuitId: 'jeddah', circuitName: 'Jeddah Corniche Circuit', Location: { locality: 'Jeddah', country: 'Saudi Arabia' } },
  albert_park: { circuitId: 'albert_park', circuitName: 'Albert Park Grand Prix Circuit', Location: { locality: 'Melbourne', country: 'Australia' } },
  suzuka: { circuitId: 'suzuka', circuitName: 'Suzuka Circuit', Location: { locality: 'Suzuka', country: 'Japan' } },
  shanghai: { circuitId: 'shanghai', circuitName: 'Shanghai International Circuit', Location: { locality: 'Shanghai', country: 'China' } },
  miami: { circuitId: 'miami', circuitName: 'Miami International Autodrome', Location: { locality: 'Miami', country: 'USA' } },
  villeneuve: { circuitId: 'villeneuve', circuitName: 'Circuit Gilles Villeneuve', Location: { locality: 'Montreal', country: 'Canada' } },
  monaco: { circuitId: 'monaco', circuitName: 'Circuit de Monaco', Location: { locality: 'Monte Carlo', country: 'Monaco' } },
  portimao: { circuitId: 'portimao', circuitName: 'Autódromo Internacional do Algarve', Location: { locality: 'Portimão', country: 'Portugal' } },
  silverstone: { circuitId: 'silverstone', circuitName: 'Silverstone Circuit', Location: { locality: 'Silverstone', country: 'UK' } },
  red_bull_ring: { circuitId: 'red_bull_ring', circuitName: 'Red Bull Ring', Location: { locality: 'Spielberg', country: 'Austria' } },
  spa: { circuitId: 'spa', circuitName: 'Circuit de Spa-Francorchamps', Location: { locality: 'Spa', country: 'Belgium' } },
  hungaroring: { circuitId: 'hungaroring', circuitName: 'Hungaroring', Location: { locality: 'Budapest', country: 'Hungary' } },
  monza: { circuitId: 'monza', circuitName: 'Autodromo Nazionale di Monza', Location: { locality: 'Monza', country: 'Italy' } },
  madring: { circuitId: 'madring', circuitName: 'Madring', Location: { locality: 'Madrid', country: 'Spain' } },
  baku: { circuitId: 'baku', circuitName: 'Baku City Circuit', Location: { locality: 'Baku', country: 'Azerbaijan' } },
  istanbul: { circuitId: 'istanbul', circuitName: 'Istanbul Park', Location: { locality: 'Istanbul', country: 'Turkey' } },
  marina_bay: { circuitId: 'marina_bay', circuitName: 'Marina Bay Street Circuit', Location: { locality: 'Marina Bay', country: 'Singapore' } },
  americas: { circuitId: 'americas', circuitName: 'Circuit of the Americas', Location: { locality: 'Austin', country: 'USA' } },
  rodriguez: { circuitId: 'rodriguez', circuitName: 'Autódromo Hermanos Rodríguez', Location: { locality: 'Mexico City', country: 'Mexico' } },
  interlagos: { circuitId: 'interlagos', circuitName: 'Autódromo José Carlos Pace', Location: { locality: 'São Paulo', country: 'Brazil' } },
  vegas: { circuitId: 'vegas', circuitName: 'Las Vegas Strip Street Circuit', Location: { locality: 'Las Vegas', country: 'USA' } },
  losail: { circuitId: 'losail', circuitName: 'Lusail International Circuit', Location: { locality: 'Lusail', country: 'Qatar' } },
  yas_marina: { circuitId: 'yas_marina', circuitName: 'Yas Marina Circuit', Location: { locality: 'Abu Dhabi', country: 'UAE' } },
} satisfies Record<string, Circuit>

/** The day before an ISO date ("2027-03-14" → "2027-03-13"). */
function dayBefore(date: string): string {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

function weekend(round: number, raceName: string, circuit: Circuit, start: string, end: string, sprint = false): Race {
  return {
    round: String(round),
    raceName,
    date: end,
    Circuit: circuit,
    FirstPractice: { date: start },
    ...(sprint ? { Sprint: { date: dayBefore(end) } } : {}),
  }
}

export const CALENDAR_2027: Race[] = [
  weekend(1, 'Bahrain Grand Prix', C.bahrain, '2027-03-12', '2027-03-14', true),
  weekend(2, 'Saudi Arabian Grand Prix', C.jeddah, '2027-03-19', '2027-03-21'),
  weekend(3, 'Australian Grand Prix', C.albert_park, '2027-04-02', '2027-04-04', true),
  weekend(4, 'Japanese Grand Prix', C.suzuka, '2027-04-09', '2027-04-11', true),
  weekend(5, 'Chinese Grand Prix', C.shanghai, '2027-04-16', '2027-04-18'),
  weekend(6, 'Miami Grand Prix', C.miami, '2027-04-30', '2027-05-02'),
  weekend(7, 'Canadian Grand Prix', C.villeneuve, '2027-05-21', '2027-05-23', true),
  weekend(8, 'Monaco Grand Prix', C.monaco, '2027-06-04', '2027-06-06', true),
  weekend(9, 'Portuguese Grand Prix', C.portimao, '2027-06-18', '2027-06-20'),
  weekend(10, 'British Grand Prix', C.silverstone, '2027-07-02', '2027-07-04', true),
  weekend(11, 'Austrian Grand Prix', C.red_bull_ring, '2027-07-09', '2027-07-11'),
  weekend(12, 'Belgian Grand Prix', C.spa, '2027-07-23', '2027-07-25'),
  weekend(13, 'Hungarian Grand Prix', C.hungaroring, '2027-07-30', '2027-08-01'),
  weekend(14, 'Italian Grand Prix', C.monza, '2027-09-03', '2027-09-05', true),
  weekend(15, 'Spanish Grand Prix', C.madring, '2027-09-10', '2027-09-12'),
  weekend(16, 'Azerbaijan Grand Prix', C.baku, '2027-09-24', '2027-09-26'),
  weekend(17, 'Turkish Grand Prix', C.istanbul, '2027-10-01', '2027-10-03'),
  weekend(18, 'Singapore Grand Prix', C.marina_bay, '2027-10-08', '2027-10-10'),
  weekend(19, 'United States Grand Prix', C.americas, '2027-10-22', '2027-10-24'),
  weekend(20, 'Mexico City Grand Prix', C.rodriguez, '2027-10-29', '2027-10-31'),
  weekend(21, 'Brazilian Grand Prix', C.interlagos, '2027-11-05', '2027-11-07', true),
  weekend(22, 'Las Vegas Grand Prix', C.vegas, '2027-11-18', '2027-11-20'),
  weekend(23, 'Qatar Grand Prix', C.losail, '2027-12-03', '2027-12-05', true),
  weekend(24, 'Abu Dhabi Grand Prix', C.yas_marina, '2027-12-10', '2027-12-12', true),
]

export const NOTES_2027 = [
  'Türkiye (Istanbul Park) is subject to FIA circuit homologation.',
]
