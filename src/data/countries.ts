export const countries = [
  {
    slug: 'spain',
    name: 'Spain',
    isoCode: 'ES',
    title: 'Spain population and migration atlas',
    description: 'Explore Spain’s population, arrivals, departures and net migration. Compare official INE data across municipalities, provinces and autonomous communities.',
    migrationYears: '2021–2025',
    populationYears: '2021–2026',
    introduction: 'Explore arrivals, departures and population across Spain, from autonomous communities to individual municipalities.',
    temporalCoverage: '2021-01-01/2026-01-01',
    sources: ['https://www.ine.es/jaxiT3/Tabla.htm?t=69767', 'https://www.ine.es/jaxiT3/Tabla.htm?t=68065'],
    downloads: [
      { name: 'Municipal migration balances', path: '/datos/saldos-69767.json' },
      { name: 'Annual reference population', path: '/datos/poblacion-68065.json' },
    ],
  },
] as const;
