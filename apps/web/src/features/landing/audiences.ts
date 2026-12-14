export const audiences = [
  {
    id: 'member', name: 'Member', path: '/for/members', action: 'Start training',
    heading: 'Train wherever you are',
    intro: 'Keep a record of what you did, what you ate and how your weight changed. Start at home and take that history with you if you join a gym.',
    benefits: ['Log sets, reps and timed exercises', 'Check meals against your daily targets', 'Compare plans from verified gyms'],
    example: 'Evening workout',
    rows: [['Squat', '3 × 10 reps'], ['Plank', '2 × 30 seconds'], ['Walking', '15 minutes']],
    guide: [
      ['Set a goal you can revisit', 'Choose your goals, experience, equipment and training setting. If you’re looking for a gym, save your preferred area and search distance. Edit the profile whenever your routine changes.'],
      ['Remember your last session', 'Pick exercises in My workouts. Record reps and optional weight for a lift, or seconds for a timed exercise. Open your history before your next session to check what you did last time.'],
      ['See how meals add up', 'Set your own calorie, protein, carbohydrate and fat targets. Choose a food from the library and enter the portion. My nutrition shows the totals for the day and links to the food data.'],
      ['Follow your weight over time', 'Log a weight in kilograms and open Weight history to compare entries on a chart. Your personal records stay private when you join a gym or switch to the trainer view.'],
      ['Join when you’re ready', 'Browse by gym name, area and maximum price. Request a plan and check My memberships for the decision. A free trial starts on approval. For a paid plan, pay the gym in full and wait for confirmation. You can renew after expiry.'],
    ],
  },
  {
    id: 'trainer', name: 'Trainer', path: '/for/trainers', action: 'Start coaching',
    heading: 'Find your next coaching role',
    intro: 'Show gyms what you coach, find vacancies that fit your experience and follow each application. Keep your own training log on the same account.',
    benefits: ['Build a professional trainer profile', 'Search jobs by gym, area or role', 'Track decisions and your own fitness'],
    example: 'Floor trainer',
    rows: [['Gym', 'Lime Yard'], ['Area', 'North Park'], ['Application', 'Shortlisted']],
    guide: [
      ['Introduce your coaching style', 'Add a summary, years of experience and specializations. Mark whether you’re looking for gym work. If you already track workouts here, create a trainer profile from your member workspace.'],
      ['Check the requirements first', 'Open Trainer jobs and search by area, gym or role. Each vacancy tells you whether the gym accepts all trainer profiles or requires a verified trainer. You don’t need a membership to apply.'],
      ['Send a focused application', 'Add a short message about why you fit the role. The gym receives your name, coaching summary, experience, specializations and verification status as they appear when you apply. Your fitness logs stay private.'],
      ['Follow the decision', 'Open My applications to see submitted, shortlisted, accepted and rejected applications. Refresh to check for a decision. If accepted, arrange your start with the gym directly.'],
      ['Keep training between roles', 'Log your own sets, timed exercises, meals and weight from My fitness. Switch to Member to request a gym membership without creating another account or starting a new training history.'],
    ],
  },
  {
    id: 'owner', name: 'Gym owner', path: '/for/gym-owners', action: 'Register a gym',
    heading: 'Run each gym separately',
    intro: 'Give people a clear way to find your gym and request a plan. Use a separate workspace for each location to keep prices, payments and hiring decisions organized.',
    benefits: ['Publish verified listings and plan prices', 'Review requests and record full payments', 'Post vacancies and shortlist trainers'],
    example: 'Membership request',
    rows: [['Plan', '30-day access'], ['Price', '₹1,200'], ['Status', 'Awaiting payment']],
    guide: [
      ['Create a private draft', 'Register your gym with a name, area and description. Add another location from the business workspace and switch gyms to manage each location’s plans, members and vacancies separately.'],
      ['Set the price and duration', 'Add plans in days or calendar months, from a three-day trial to a year of access. Set the price to zero for a free trial. Each person can use one free trial per gym.'],
      ['Get listed in search', 'Submit your draft and verification evidence for review. If it comes back with a reason, correct it and resubmit. Visitors see the approved listing and prices. Private evidence stays out of the directory.'],
      ['Manage requests and payments', 'Approve or reject requests in Memberships. Free access starts on approval. For paid plans, record the full offline payment by cash, UPI, card or bank transfer to activate access. Check dates before a renewal.'],
      ['Hire for the right location', 'Once verified, post a vacancy and decide whether applicants need verified profiles. Review each application, shortlist candidates and record a decision. Trainers can check the result in their own workspace.'],
    ],
  },
] as const

export type Audience = typeof audiences[number]
