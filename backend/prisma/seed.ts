import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create default plans
  const freePlan = await prisma.plan.upsert({
    where: { stripePriceId: 'price_free' },
    update: {},
    create: {
      name: 'Free',
      stripePriceId: 'price_free',
      monthlyCredits: 100,
      priceCents: 0,
      features: {
        maxJobs: 3,
        maxLeadsPerJob: 50,
        exports: 3,
        support: 'community',
      },
    },
  });

  const starterPlan = await prisma.plan.upsert({
    where: { stripePriceId: 'price_starter' },
    update: {},
    create: {
      name: 'Starter',
      stripePriceId: 'price_starter', // Replace with actual Stripe price ID
      monthlyCredits: 1000,
      priceCents: 2900, // $29
      features: {
        maxJobs: 20,
        maxLeadsPerJob: 200,
        exports: 'unlimited',
        support: 'email',
        enrichment: true,
      },
    },
  });

  const proPlan = await prisma.plan.upsert({
    where: { stripePriceId: 'price_pro' },
    update: {},
    create: {
      name: 'Pro',
      stripePriceId: 'price_pro', // Replace with actual Stripe price ID
      monthlyCredits: 5000,
      priceCents: 7900, // $79
      features: {
        maxJobs: 'unlimited',
        maxLeadsPerJob: 500,
        exports: 'unlimited',
        support: 'priority',
        enrichment: true,
        api: true,
      },
    },
  });

  const enterprisePlan = await prisma.plan.upsert({
    where: { stripePriceId: 'price_enterprise' },
    update: {},
    create: {
      name: 'Enterprise',
      stripePriceId: 'price_enterprise', // Replace with actual Stripe price ID
      monthlyCredits: 25000,
      priceCents: 29900, // $299
      features: {
        maxJobs: 'unlimited',
        maxLeadsPerJob: 'unlimited',
        exports: 'unlimited',
        support: 'dedicated',
        enrichment: true,
        api: true,
        webhooks: true,
        sso: true,
      },
    },
  });

  console.log('✅ Created plans:', {
    free: freePlan.id,
    starter: starterPlan.id,
    pro: proPlan.id,
    enterprise: enterprisePlan.id,
  });

  console.log('🌱 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
