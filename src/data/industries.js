// Industries ISL places in, merged from the live Contract and Direct Hire pages.
// `contract` / `direct` say which service covers it. This drives the industry matrix.
// Descriptions are from the live site where one existed.
//
// Industries with a `slug` get their own page at /industries/<slug>/ (src/pages/industries/[slug].astro):
//   groups the roles ISL fills, in groups: [['Drivers', ['Class 1 drivers', ...]], ...]. `roles` is the flat list.
//   photo    the hero photo: a key from src/data/stock.json (or photos.js stock); none shows until it's saved
//   reading  blog posts (slugs from posts.js) for that industry
//   match  which of our open jobs belong to it, by job title. A job belongs to the FIRST industry
//          in `pageOrder` whose pattern matches, so "Class 3 Driver (Recycling)" is waste and
//          recycling, and "Warehouse Labourer / Forklift Operator" is warehousing, not construction.

export const industries = [
  { name: 'Construction and skilled trades', slug: 'construction-and-trades', photo: 'construction', reading: ['trades-shortage-atlantic-canada-2026', 'halifax-industrial-trades-jobs'],
    groups: [
      ['Labour and equipment', ['General labourers', 'Skilled labourers', 'Construction labourers', 'Demolition labourers', 'Landscape labourers', 'Traffic control personnel', 'Heavy equipment operators', 'Heavy equipment technicians']],
      ['Building trades', ['Carpenters', 'Carpenter helpers', 'Framers', 'Concrete workers', 'Formwork carpenters', 'Steel stud framers', 'Drywall installers', 'Painters', 'Building erectors', 'Restoration technicians']],
      ['Industrial trades', ['Scaffolders', 'Millwrights', 'Welders', 'Pipefitters', 'Steamfitters', 'Electricians', 'Instrumentation technicians', 'Industrial mechanics', 'Ironworkers', 'Riggers', 'Insulators', 'Industrial maintenance technicians']],
      ['Safety and supervision', ['Confined space attendants', 'Safety watch personnel', 'HSE advisors', 'Site foremen', 'Construction supervisors']]],  // roles, sorted into the filters on the page
    alsoDirect: ['Site superintendents', 'Project coordinators', 'Project managers', 'Engineering technicians', 'Mechanical and electrical designers'],
    intro: 'We supply labourers, skilled tradespeople and technical staff for residential, commercial, civil and industrial construction, from everyday site work to major industrial projects, shutdowns and maintenance.',
    feature: { title: 'Industrial and technical services', photos: ['project-industrial-site', 'welder'],
      text: 'We crew major industrial construction projects, plant maintenance, shutdowns and turnarounds across Atlantic Canada. That includes specialized trades, safety professionals, supervisors, and engineering and technical staff for mining, oil and gas, energy and heavy industry.' },
    cover: ['Specialized trades and technical staff', 'Shutdowns and turnarounds', 'Crews that scale with the project', 'Health and safety management'],
    after: 'weekend projects and time-sensitive shutdowns', cta: 'Keep your projects moving.',
    match: /carpent|construction|electric|erector|foreman|labou?rer|landscap|technician|inspector|plumb|weld|scaffold|pipefit|steamfit|ironwork|rigger|insulat|drywall|framer|concrete|painter|traffic control/i,
    contract: true, direct: true,
    note: 'Trades and labour professionals who keep sites productive and timelines on track.' },
  { name: 'Warehousing, logistics and transportation', slug: 'warehousing-and-logistics', photo: 'cand-warehouse-forklift-man', reading: ['halifax-industrial-trades-jobs'], 
    groups: [
      ['Warehouse', ['Warehouse associates', 'Warehouse labourers', 'Material handlers', 'Order pickers and packers', 'Shippers and receivers', 'Inventory clerks', 'Freight handlers', 'Dock workers', 'Truck and container unloaders', 'Yard labourers']],
      ['Equipment', ['Forklift operators', 'Reach truck operators', 'Pallet jack operators', 'Yard shunters']],
      ['Drivers', ['Class 1 drivers', 'Class 3 drivers', 'Class 5 delivery drivers', 'Driver helpers', 'Courier drivers', 'Flatbed truck drivers', 'Tractor-trailer drivers']],
      ['Coordination and supervision', ['Dispatchers', 'Logistics coordinators', 'Shipping and receiving coordinators', 'Warehouse supervisors', 'Distribution centre supervisors']]],  // roles, sorted into the filters on the page
    intro: 'We supply safety-conscious workers for warehousing, distribution, logistics and transportation, from inventory and order fulfilment to freight handling and driving.',
    cover: ['Peak-season scaling', 'Qualified drivers and equipment operators', 'Multi-shift coverage', 'Supply chain continuity'],
    after: 'extended shifts and weekend freight', cta: 'Keep your supply chain moving.',
    match: /forklift|warehouse|shipper|receiver|picker|packer|dock|inventory|material handler|driver|logistics|courier|freight|shunter|dispatch|unload|reach truck|pallet/i,
    contract: true, direct: true,
    note: 'Safety-focused people who keep inventory moving and shipments on schedule.' },
  { name: 'Manufacturing and production', slug: 'manufacturing', photo: 'cand-factory-walk', reading: ['halifax-industrial-trades-jobs'], 
    groups: [
      ['Production', ['Production workers', 'Production line workers', 'Assembly workers', 'Packaging workers', 'Food processing workers', 'Seafood processing workers', 'Manufacturing labourers', 'Fabrication labourers']],
      ['Operators', ['Machine operators', 'Process operators', 'Equipment operators', 'Batch operators', 'Mixing and blending operators', 'Forklift operators', 'Material handlers']],
      ['Quality and sanitation', ['Quality control inspectors', 'Quality assurance technicians', 'Industrial sanitation workers', 'Industrial cleaners']],
      ['Leads and supervisors', ['Production technicians', 'Production coordinators', 'Line leaders', 'Shift supervisors', 'Production supervisors', 'Plant supervisors']]],  // roles, sorted into the filters on the page
    intro: 'We supply safety-conscious workers for manufacturing, processing, assembly and packaging, from seasonal production runs to ongoing multi-shift operations.',
    cover: ['Production and shift coverage', 'Crews that scale with demand', 'Safety and quality awareness', 'Less downtime'],
    after: 'night shifts and production deadlines', cta: 'Build a workforce that delivers.',
    match: /assembl|production|manufactur|machine|millwright|plant|kitting|fabricat|process(ing|or)|packag|seafood|sanitation|batch|line lead/i,
    contract: true, direct: true,
    note: 'Detail-oriented people who keep lines running and quality standards met.' },
  { name: 'Energy, mining and natural resources', contract: true, direct: true,
    note: 'Experienced professionals who keep sites operating safely and assets maintained.' },
  { name: 'Hospitality, retail and customer service', slug: 'hospitality', photo: 'cand-kitchen-busy', 
    groups: [
      ['Food and beverage', ['Banquet servers', 'Line and prep cooks', 'Kitchen stewards and dishwashers', 'Bartenders', 'Food service workers', 'Catering attendants', 'Concession attendants']],
      ['Events and venues', ['Event staff', 'Event technicians', 'Arena and event conversion crews', 'Event setup and teardown crews', 'Ushers and ticket attendants', 'Guest services attendants', 'Event and venue cleaners', 'Event and hospitality supervisors']],
      ['Hotels and retail', ['Housekeeping and room attendants', 'Hotel front desk agents', 'Retail sales associates', 'Cashiers', 'Merchandisers', 'Inventory and stock associates']],
      ['Customer service', ['Customer service representatives', 'Contact centre agents', 'Bilingual customer service representatives']]],  // roles, sorted into the filters on the page
    intro: 'We staff hospitality, food service, retail, entertainment venues and customer service teams, from major sporting events, concerts and conventions to seasonal peaks and everyday shifts.',
    feature: { title: 'Large-scale event staffing', photos: ['event-race-catamaran', 'event-outdoor-festival'],
      text: 'We staff some of Atlantic Canada’s largest sporting, entertainment and convention venues, and internationally recognized events: food and beverage teams, event crews and arena conversions, often on short notice.' },
    cover: ['Venue and arena crews', 'Seasonal and peak-period cover', 'Customer-focused people', 'Short-notice deployments'],
    after: 'evening events, weekend functions and peak periods', cta: 'Great people. Great experiences.',
    match: /server|cook|banquet|kitchen|steward|event|hospitality|retail|cashier|housekeep|cleaner|bartend|dishwash|concession|usher|merchandis|front desk/i,
    contract: true, direct: true,
    note: 'Front-of-house and back-of-house talent, plus customer-facing roles that represent your brand.' },
  { name: 'Administrative, office and contact centre', slug: 'administrative-and-office', photo: 'cand-office-documents',
    groups: [
      ['Office', ['Administrative assistants', 'Executive assistants', 'Bilingual administrative assistants', 'Receptionists', 'Office administrators', 'Office coordinators', 'Administrative clerks', 'Scheduling coordinators', 'Service coordinators', 'Office support staff']],
      ['Records and data', ['Data entry clerks', 'Records management clerks', 'Document control clerks', 'Filing clerks', 'Order entry clerks']],
      ['Contact centre', ['Customer service representatives', 'Contact centre agents', 'Bilingual customer service representatives', 'Collections representatives']],
      ['Finance and HR', ['Billing clerks', 'Payroll clerks', 'AP/AR clerks', 'Human resources assistants', 'Recruitment coordinators']]],  // roles, sorted into the filters on the page
    intro: 'We supply administrative, clerical, office and contact centre staff across many industries, from short-term cover and special projects to large contact centre teams.',
    cover: ['Bilingual recruiting', 'Short and long-term office cover', 'Large contact centre teams', 'Professional and specialized staff'],
    after: 'extended contact centre hours and special projects', cta: 'The right people keep business moving.',
    match: /admin|payroll|accounts|clerk|reception|assistant|agent|data entry|coordinator|office|customer service|contact centre|call centre|collections|billing/i,
    contract: true, direct: false,
    note: 'Organized professionals who keep offices and day-to-day operations running smoothly.' },
  { name: 'Waste and recycling', slug: 'waste-and-recycling', photo: 'cand-waste-landfill', 
    groups: [
      ['Drivers and operators', ['Class 1 and Class 3 drivers', 'Roll-off truck drivers', 'Front-load and rear-load truck drivers', 'Vacuum truck drivers and operators', 'Heavy equipment operators']],
      ['Collection and sorting', ['Waste collection labourers', 'Recycling sorters and pickers', 'Transfer station attendants', 'Landfill labourers', 'Yard labourers']],
      ['Industrial and liquid waste', ['Vacuum truck labourers', 'High-pressure water blasting technicians', 'Industrial cleaning labourers', 'Liquid waste technicians', 'Environmental services technicians']]],  // roles, sorted into the filters on the page
    intro: 'We supply safety-conscious workers for solid and liquid waste collection, recycling, processing, industrial cleaning and environmental services, from municipal routes to industrial waste management.',
    cover: ['Safety-conscious workers', 'Seasonal and volume swings', 'Specialized equipment operators', 'Reliable route coverage'],
    after: 'early collection routes and unexpected gaps', cta: 'Keep your operations moving.',
    match: /garbage|recycl|waste|sort|landfill|vacuum truck|roll-off|transfer station|water blast/i,
    contract: true, direct: false,
    note: 'Personnel who keep collection, processing and disposal running efficiently and in compliance.' },
  { name: 'Engineering and technical services', contract: false, direct: true,
    note: 'Engineering and technical professionals who maintain compliance in complex operations.' },
  { name: 'Finance and business operations', contract: false, direct: true,
    note: 'Finance and operations professionals who improve processes and support decisions.' },
  { name: 'Executive and professional services', contract: false, direct: true,
    note: 'Senior leaders and specialists who provide direction and long-term impact.' },
  { name: 'Technology and IT', contract: false, direct: true,
    note: 'IT professionals who keep systems secure, scalable and aligned with the business.' },
  { name: 'Healthcare and life services', contract: false, direct: true,
    note: 'Professionals who balance technical expertise with strict regulatory and safety standards.' },
  { name: 'Public sector and education', contract: false, direct: true,
    note: 'People who serve public institutions with accountability and compliance in mind.' },
  { name: 'Agriculture and farming', contract: false, direct: true,
    note: 'Agricultural professionals who understand seasonal demands and modern farming operations.' },
];

// The flat role list (meta descriptions, search) comes from the groups
industries.forEach((i) => { if (i.groups) i.roles = i.groups.flatMap(([, r]) => r); });
// The industries with their own page, in the order a job is checked against them
export const pageOrder = ['waste-and-recycling', 'hospitality', 'warehousing-and-logistics', 'manufacturing', 'construction-and-trades', 'administrative-and-office'];
export const industryPages = pageOrder.map((slug) => industries.find((i) => i.slug === slug));
export const industryOf = (title = '') => (industryPages.find((i) => i.match.test(title)) || {}).slug || '';
