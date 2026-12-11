import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const categories = [
  ['plumbing','Plumbing','Leaks, taps, pipes, drainage and water motors',1,['Leak repair','Tap and fixture installation','Drainage','Water motors']],
  ['electrical','Electrical work','Fans, lights, switches and electrical repairs',1,['Lighting and fans','Switches and sockets','Wiring repair','UPS and inverter']],
  ['ac-appliance-repair','AC & appliance repair','Air conditioning, refrigerators and washing machines',1,['AC repair','Refrigerator repair','Washing machine repair','Geyser repair']],
  ['carpentry-handyman','Carpentry & handyman','Doors, cabinets, shelves and small repairs',1,['Furniture repair','Doors and cabinets','Furniture assembly','General handyman']],
  ['cleaning','Cleaning','Home, deep and move-in cleaning',1,['Home cleaning','Deep cleaning','Move-in cleaning']],
  ['masonry','Masonry','Brickwork, plastering and wall repairs',2,['Brickwork','Plastering','Wall repair']],
  ['construction','Construction','Construction, renovation and building work',2,['Renovation','Building work','Construction labor']],
  ['general-labor','General labor & helpers','Construction helpers, loading and daily-wage work',2,['Construction helper','Loading and unloading','Daily-wage labor']],
  ['painting','Painting','Interior, exterior and repainting',2,['Interior painting','Exterior painting','Putty and repainting']],
  ['tile-marble','Tile & marble','Flooring, bathrooms and tile repairs',2,['Floor tiles','Bathroom tiles','Marble work']],
  ['ac-repair','AC repair','Air conditioning installation, repair and maintenance',2,['AC installation','AC repair','AC maintenance']],
  ['appliance-repair','Appliance repair','Refrigerators, washing machines and home appliances',2,['Refrigerator repair','Washing machine repair','Small appliance repair']],
  ['welding','Welding & fabrication','Metal gates, grills and fabrication',2,['Gate and grill','Metal fabrication']],
  ['roofing','Roofing','Roof repair, waterproofing and installation',2,['Roof repair','Waterproofing','Roof installation']],
  ['gardening','Gardening','Garden care, landscaping and planting',2,['Garden maintenance','Landscaping','Planting']],
  ['pest-control','Pest control','Inspection and treatment for common pests',2,['Pest inspection','Pest treatment']],
  ['moving','Movers & shifting helpers','Packing, lifting and local shifting',2,['Home shifting','Packing helper','Loading helper']],
  ['it-services','IT services','Computer setup, software and technical support',2,['Computer repair','Network setup','Technical support']],
  ['other-services','Other','Other skilled services and professional work',2,['Other skilled service']],
  ['solar','Solar technicians','Solar installation and maintenance',3,['Solar installation','Solar maintenance']]
] as const;
async function main(){for(const [slug,name,description,priority,subs] of categories){const category=await prisma.category.upsert({where:{slug},update:{name,description,priority,active:priority<3},create:{slug,name,description,priority,active:priority<3}});for(const subName of subs){const subSlug=`${slug}-${subName.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`;await prisma.subcategory.upsert({where:{slug:subSlug},update:{name:subName,categoryId:category.id,active:priority<3},create:{slug:subSlug,name:subName,categoryId:category.id,active:priority<3}});}}console.log(`Seeded ${categories.length} service categories.`);}
main().catch(e=>{console.error(e);process.exit(1)}).finally(async()=>prisma.$disconnect());
