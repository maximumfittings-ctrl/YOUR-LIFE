// Seeds service categories, issue presets and the demo accounts.
// Idempotent: safe to run again (`npm run db:seed`).
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CATEGORIES = [
  {
    slug: 'plumbing', name: 'Plumbing', nameHi: 'प्लंबिंग',
    issues: [
      ['wash-basin-leak', 'Wash basin leakage', 'वॉश बेसिन से पानी टपकना'],
      ['tap-repair', 'Tap / faucet repair', 'नल की मरम्मत'],
      ['blocked-drain', 'Blocked drain or sink', 'नाली या सिंक जाम'],
      ['flush-tank', 'Toilet flush not working', 'फ़्लश टैंक खराब'],
      ['pipe-leak', 'Pipe leakage', 'पाइप से रिसाव'],
      ['other', 'Other plumbing issue', 'अन्य प्लंबिंग समस्या'],
    ],
  },
  {
    slug: 'electrical', name: 'Electrical', nameHi: 'इलेक्ट्रिकल',
    issues: [
      ['switch-socket', 'Switch / socket not working', 'स्विच या सॉकेट खराब'],
      ['fan', 'Fan repair or installation', 'पंखे की मरम्मत / इंस्टॉलेशन'],
      ['light-fitting', 'Light fitting', 'लाइट फिटिंग'],
      ['mcb-trip', 'MCB keeps tripping', 'MCB बार-बार गिरना'],
      ['other', 'Other electrical issue', 'अन्य इलेक्ट्रिकल समस्या'],
    ],
  },
  {
    slug: 'cleaning', name: 'Cleaning', nameHi: 'सफ़ाई',
    issues: [
      ['kitchen-deep-clean', 'Kitchen deep clean', 'रसोई की गहरी सफ़ाई'],
      ['bathroom', 'Bathroom cleaning', 'बाथरूम सफ़ाई'],
      ['full-home', 'Full home cleaning', 'पूरे घर की सफ़ाई'],
      ['other', 'Other cleaning work', 'अन्य सफ़ाई कार्य'],
    ],
  },
  {
    slug: 'domestic-help', name: 'Domestic Help', nameHi: 'घरेलू सहायता',
    issues: [
      ['hourly-help', 'Hourly household help', 'घंटे के हिसाब से घरेलू मदद'],
      ['utensils-laundry', 'Utensils & laundry', 'बर्तन और कपड़े'],
      ['other', 'Other household work', 'अन्य घरेलू कार्य'],
    ],
  },
  {
    slug: 'cooking', name: 'Cooking', nameHi: 'खाना बनाना',
    issues: [
      ['daily-meals', 'Daily meals', 'रोज़ का खाना'],
      ['party-cooking', 'Party / function cooking', 'पार्टी या समारोह के लिए खाना'],
      ['other', 'Other cooking need', 'अन्य खाना संबंधी ज़रूरत'],
    ],
  },
  {
    slug: 'appliance-repair', name: 'Appliance Repair', nameHi: 'उपकरण मरम्मत',
    issues: [
      ['ac-service', 'AC service / not cooling', 'AC सर्विस / ठंडा नहीं कर रहा'],
      ['washing-machine', 'Washing machine repair', 'वॉशिंग मशीन मरम्मत'],
      ['refrigerator', 'Refrigerator repair', 'फ्रिज मरम्मत'],
      ['ro-purifier', 'RO water purifier service', 'RO वॉटर प्यूरीफायर सर्विस'],
      ['other', 'Other appliance issue', 'अन्य उपकरण समस्या'],
    ],
  },
  {
    slug: 'carpentry', name: 'Carpentry', nameHi: 'बढ़ईगीरी',
    issues: [
      ['door-lock', 'Door or lock repair', 'दरवाज़ा या ताला मरम्मत'],
      ['furniture-repair', 'Furniture repair', 'फ़र्नीचर मरम्मत'],
      ['other', 'Other carpentry work', 'अन्य बढ़ईगीरी कार्य'],
    ],
  },
];

// Same ids and details as the demo accounts in server.js.
const USERS = [
  { id: 'demo_user_ananya', displayName: 'Ananya Sharma (Receiver)', phone: '+91 98201 11223', accountType: 'USER', locality: 'Naigaon East' },
  { id: 'demo_provider_a', displayName: 'Ramesh Patil (Provider A)', phone: '+91 98202 22334', accountType: 'PROVIDER', locality: 'Naigaon East', isAvailable: true, ratingAvg: 2.0, ratingCount: 1, categories: ['plumbing', 'cleaning', 'domestic-help'] },
  { id: 'demo_provider_b', displayName: 'Sunita Verma (Provider B)', phone: '+91 98203 33445', accountType: 'PROVIDER', locality: 'Naigaon East', isAvailable: true, ratingAvg: 4.8, ratingCount: 19, categories: ['domestic-help', 'cooking'] },
  { id: 'demo_owner_deshmukh', displayName: 'Vikram Deshmukh (Owner)', phone: '+91 98204 44556', accountType: 'USER', locality: 'Naigaon East' },
  { id: 'demo_agent_mehta', displayName: 'Karan Mehta Estates (Agent)', phone: '+91 98205 55667', accountType: 'PROVIDER', locality: 'Naigaon East', isAvailable: true, ratingAvg: 4.5, ratingCount: 12, categories: [] },
  { id: 'demo_tenant_rohit', displayName: 'Rohit Kulkarni (Tenant)', phone: '+91 98206 66778', accountType: 'USER', locality: 'Naigaon East' },
];

async function main() {
  const categoryIds = {};
  for (const [index, c] of CATEGORIES.entries()) {
    const category = await prisma.serviceCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, nameHi: c.nameHi, sortOrder: index },
      create: { slug: c.slug, name: c.name, nameHi: c.nameHi, sortOrder: index },
    });
    categoryIds[c.slug] = category.id;
    for (const [i, [slug, name, nameHi]] of c.issues.entries()) {
      await prisma.issueType.upsert({
        where: { categoryId_slug: { categoryId: category.id, slug } },
        update: { name, nameHi, sortOrder: i },
        create: { categoryId: category.id, slug, name, nameHi, sortOrder: i },
      });
    }
  }

  for (const { categories = [], ...u } of USERS) {
    await prisma.user.upsert({ where: { id: u.id }, update: u, create: u });
    await prisma.providerCategory.deleteMany({ where: { providerId: u.id } });
    if (categories.length) {
      await prisma.providerCategory.createMany({
        data: categories.map((slug) => ({ providerId: u.id, categoryId: categoryIds[slug] })),
      });
    }
  }

  console.log(`Seeded ${CATEGORIES.length} categories and ${USERS.length} users.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
