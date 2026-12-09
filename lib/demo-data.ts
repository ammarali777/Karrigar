export type DemoJob = {
  id: string;
  title: string;
  category: string;
  categorySlug: string;
  description: string;
  city: string;
  area: string;
  budget: string;
  posted: string;
  urgency: string;
  applicants: number;
  customer: string;
  verified: boolean;
};

export const demoJobs: DemoJob[] = [
  { id: 'job-101', title: 'Repair leaking kitchen sink', category: 'Plumbing', categorySlug: 'plumbing', description: 'The kitchen sink is leaking from the pipe underneath. Please inspect the connection, replace worn parts and test everything before leaving.', city: 'Islamabad', area: 'F-10', budget: 'PKR 2,000–4,000', posted: '12 min ago', urgency: 'Flexible', applicants: 4, customer: 'Ayesha Khan', verified: true },
  { id: 'job-102', title: 'Install three ceiling fans', category: 'Electrical work', categorySlug: 'electrical', description: 'Need a careful electrician to install three ceiling fans and check the existing switches in a furnished home.', city: 'Rawalpindi', area: 'Bahria Town', budget: 'PKR 4,000–7,000', posted: '38 min ago', urgency: 'This week', applicants: 7, customer: 'Hamza R.', verified: true },
  { id: 'job-103', title: 'Paint two bedroom apartment', category: 'Painting', categorySlug: 'painting', description: 'Two bedrooms need a fresh coat of washable interior paint. Customer will provide paint; provider should bring tools and cover furniture.', city: 'Islamabad', area: 'G-11', budget: 'PKR 18,000–28,000', posted: '1 hr ago', urgency: 'Within 10 days', applicants: 3, customer: 'Bilal Ahmed', verified: false },
  { id: 'job-104', title: 'Move furniture to new apartment', category: 'Movers & shifting helpers', categorySlug: 'moving', description: 'Moving a sofa, beds, dining table and packed boxes from a first-floor apartment to a nearby ground-floor home.', city: 'Rawalpindi', area: 'Saddar', budget: 'PKR 8,000–12,000', posted: '2 hrs ago', urgency: 'Saturday', applicants: 5, customer: 'Maham S.', verified: true },
  { id: 'job-105', title: 'Fix bathroom tiles and grout', category: 'Tile & marble', categorySlug: 'tile-marble', description: 'Replace cracked tiles around the shower and refresh the grout. Please share photos of similar work with your offer.', city: 'Islamabad', area: 'DHA Phase 2', budget: 'PKR 6,000–10,000', posted: '3 hrs ago', urgency: 'Flexible', applicants: 2, customer: 'Omar Farooq', verified: true },
  { id: 'job-106', title: 'Deep clean before moving in', category: 'Cleaning', categorySlug: 'cleaning', description: 'Deep clean a three-bedroom home including kitchen cabinets, bathrooms, windows and floors before move-in.', city: 'Islamabad', area: 'E-11', budget: 'PKR 10,000–15,000', posted: '5 hrs ago', urgency: 'Next weekend', applicants: 8, customer: 'Sana I.', verified: true }
];

export const demoProviders = [
  { id: 'pro-1', name: 'Usman Electric', trade: 'Electrical work', rating: '4.9', reviews: 86, area: 'Islamabad & Rawalpindi', initials: 'UE', color: '#0f9d8a', response: 'Usually replies in 10 min', verified: true },
  { id: 'pro-2', name: 'Rashid Plumbing Co.', trade: 'Plumbing', rating: '4.8', reviews: 54, area: 'Islamabad', initials: 'RP', color: '#4776e6', response: 'Usually replies in 25 min', verified: true },
  { id: 'pro-3', name: 'CleanNest Team', trade: 'Cleaning', rating: '4.7', reviews: 39, area: 'Islamabad & Rawalpindi', initials: 'CN', color: '#e68a3a', response: 'Usually replies in 1 hr', verified: true }
];
