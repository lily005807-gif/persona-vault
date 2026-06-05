import { db } from "../src/lib/db/client";
import { personas } from "../src/lib/db/schema/personas";
import { contacts } from "../src/lib/db/schema/contacts";
import { contactPersonas } from "../src/lib/db/schema/contact-personas";
import { events } from "../src/lib/db/schema/events";
import { eq } from "drizzle-orm";

const UID = "test-user-seed-001";

async function seed() {
  console.log("🧹 Cleaning old data...");
  await db.delete(events).where(eq(events.userId, UID));
  await db.delete(contactPersonas).where(eq(contactPersonas.userId, UID));
  await db.delete(contacts).where(eq(contacts.userId, UID));
  await db.delete(personas).where(eq(personas.userId, UID));

  console.log("📝 Inserting personas...");
  const [p1, p2, p3, p4] = await db.insert(personas).values([
    { userId: UID, name: "James Miller", alias: "Jay — Creative", type: "daily",
      occupation: "Freelance Graphic Designer", city: "Austin, TX", age: "29", badge: "Low-key",
      backstory: "Works remotely for a mid-size agency. Enjoys cycling and street photography on weekends." },
    { userId: UID, name: "James Miller", alias: "James M. — Strategy", type: "dating",
      occupation: "Business Strategy Consultant", city: "San Francisco, CA", age: "31",
      backstory: "Based in SF, travels to NYC often. Works with Series-B startups on go-to-market strategy." },
    { userId: UID, name: "James Miller", alias: "The Cipher", type: "larp",
      occupation: "Private Investigator", city: "1940s Chicago", age: "38",
      faction: "Neutral", personality: "Calm, perceptive, rarely shows emotion.",
      backstory: "Former city detective turned private eye after a political scandal." },
    { userId: UID, name: "James Miller", alias: "JM — Product Lead", type: "work",
      occupation: "Product Manager", city: "New York, NY", age: "30", badge: "Professional",
      backstory: "Leads a product team at a fintech. Keeps LinkedIn polished but avoids sharing salary details." },
  ]).returning({ id: personas.id, alias: personas.alias }).execute();

  console.log("👥 Inserting contacts...");
  const [c1, c2, c3, c4, c5, c6] = await db.insert(contacts).values([
    { userId: UID, name: "Lily Chen", relation: "friend",
      context: "Met at Austin Cycling Club meetup, Oct 2023",
      company: "Adobe Systems", city: "Austin, TX", tags: "cycling,photography,long-term" },
    { userId: UID, name: "Ryan Torres", relation: "colleague",
      context: "Former co-worker at previous agency",
      company: "Ogilvy NY", city: "New York, NY", tags: "design,ex-colleague" },
    { userId: UID, name: "Mia Harrison", relation: "dating",
      context: "Met through mutual friend at SF rooftop party",
      city: "San Francisco, CA", tags: "startup-world,investor-circle" },
    { userId: UID, name: "GM Victor Cross", relation: "stranger",
      context: "Game master for the mystery LARP series", tags: "larp,game-master" },
    { userId: UID, name: "Sophie Lin", relation: "colleague",
      context: "Tech blogger collab, met at Product Hunt event",
      city: "New York, NY", tags: "media,partnership,tech" },
    { userId: UID, name: "Emma Park", relation: "friend",
      context: "College roommate, reconnected via LinkedIn",
      city: "Chicago, IL", tags: "old-friend,college,trust" },
  ]).returning({ id: contacts.id, name: contacts.name }).execute();

  console.log("🔗 Binding personas to contacts...");
  await db.insert(contactPersonas).values([
    { userId: UID, personaId: p1.id, contactId: c1.id, bindingNote: "She knows me as Jay, freelance designer in Austin. Met cycling." },
    { userId: UID, personaId: p1.id, contactId: c2.id, bindingNote: "Old colleague — knows I do design, no details on salary or clients." },
    { userId: UID, personaId: p2.id, contactId: c3.id, bindingNote: "Using SF consultant persona. Never mentioned Austin or design background." },
    { userId: UID, personaId: p2.id, contactId: c2.id, bindingNote: "Ran into Ryan in NY. Told him I'm James doing strategy consulting." },
    { userId: UID, personaId: p3.id, contactId: c4.id, bindingNote: "LARP-only persona. Victor knows my character, not real identity." },
    { userId: UID, personaId: p4.id, contactId: c5.id, bindingNote: "Sophie knows me as PM at fintech. Collab only, kept it professional." },
    { userId: UID, personaId: p1.id, contactId: c6.id, bindingNote: "Emma thinks I'm still freelancing in Austin." },
    { userId: UID, personaId: p2.id, contactId: c6.id, bindingNote: "Told Emma I was traveling for consulting — she's now in Chicago." },
  ]).execute();

  console.log("📋 Inserting timeline events...");
  await db.insert(events).values([
    { userId: UID, contactId: c1.id, type: "note",
      content: "She asked about my team size. Said around 12 people at the studio.",
      aiHint: "She might ask what projects the team works on next time. Stay consistent." },
    { userId: UID, contactId: c1.id, type: "note",
      content: "Talked about income briefly. Said I earn 'enough to get by comfortably'." },
    { userId: UID, contactId: c1.id, type: "anniversary",
      content: "First met at Austin Cycling Club", eventDate: "2023-10-14" },
    { userId: UID, contactId: c1.id, type: "item",
      content: "Gave her a photo print from our ride along Barton Creek.", eventDate: "2024-01-20" },
    { userId: UID, contactId: c2.id, type: "note",
      content: "Ryan mentioned he's still at Ogilvy. I said I went independent — no mention of SF.",
      aiHint: "Risk: he might ask for an agency website or client names. Keep the answer vague." },
    { userId: UID, contactId: c2.id, type: "note",
      content: "Bumped into him at an NYC design event. He introduced me as 'James the strategy guy'." },
    { userId: UID, contactId: c2.id, type: "incident",
      content: "He found my old Behance portfolio. Told him it's from a previous chapter and I've pivoted." },
    { userId: UID, contactId: c3.id, type: "note",
      content: "She asked what startups I work with. Said Series B/C, mostly SaaS." },
    { userId: UID, contactId: c3.id, type: "note",
      content: "Told her I have a studio in SoMa. (It's actually a co-working membership.)",
      aiHint: "She might suggest meeting near SoMa. Pick a café in that area to stay consistent." },
    { userId: UID, contactId: c4.id, type: "note",
      content: "Victor briefed me on The Cipher's rival faction — The Clockwork Guild." },
    { userId: UID, contactId: c4.id, type: "incident",
      content: "LARP session 3: The Cipher uncovered a forged document. Victor ruled it a plot twist." },
    { userId: UID, contactId: c5.id, type: "note",
      content: "She asked about my company. Said it's a 50-person fintech in the payments space." },
    { userId: UID, contactId: c5.id, type: "note",
      content: "Collab post went live. She referred to me as 'James, PM at a NYC fintech'." },
    { userId: UID, contactId: c6.id, type: "note",
      content: "She still thinks I'm freelancing in Austin. Haven't corrected her.",
      aiHint: "Conflict risk: she may ask about Austin friends or the agency. Stay consistent with the Austin-designer story." },
    { userId: UID, contactId: c6.id, type: "note",
      content: "Said I was 'traveling for consulting work' to explain being in SF last month." },
  ]).execute();

  console.log("✅ English seed data complete!");
  console.log(`   Personas : ${[p1,p2,p3,p4].map(p=>p.alias).join(" | ")}`);
  console.log(`   Contacts : ${[c1,c2,c3,c4,c5,c6].map(c=>c.name).join(" | ")}`);
  console.log(`   Conflicts: Ryan Torres (Daily + Dating), Emma Park (Daily + Dating)`);
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
