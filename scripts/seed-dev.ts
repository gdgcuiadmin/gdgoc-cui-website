// Fills a local database with made-up content and two staff accounts for trying the admin.
// Usage: pnpm db:seed [--reset]
// Refuses to run against anything but localhost, so it can't touch Neon.
import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";
import sharp from "sharp";

import { DEV_ACCOUNTS, DEV_PASSWORD } from "../src/lib/dev-accounts";
import type { UploadTarget } from "../src/lib/uploads";
import * as schema from "../src/server/db/schema";
import { storeImage } from "../src/server/storage";
import { connect, isLocalUrl, describeError } from "./db";

// Plain colour blocks stand in for photos. They're stored like real uploads, always in the local
// .uploads/ folder (never Vercel Blob), so the admin and the image optimizer behave as they will live.
async function placeholder(
  target: UploadTarget,
  background: string,
  width: number,
  height: number,
) {
  const png = await sharp({ create: { width, height, channels: 3, background } })
    .png()
    .toBuffer();
  return storeImage(new Blob([new Uint8Array(png)], { type: "image/png" }), target);
}

async function placeholders() {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  return {
    workshop: await placeholder("events", "#4285f4", 1200, 900),
    buildNight: await placeholder("events", "#ea4335", 1200, 900),
    lead: await placeholder("team", "#fbbc04", 800, 1000),
    member: await placeholder("team", "#34a853", 640, 640),
    photos: [
      await placeholder("gallery", "#4285f4", 1600, 1200),
      await placeholder("gallery", "#34a853", 1600, 1067),
      await placeholder("gallery", "#fbbc04", 1200, 1600),
    ],
    template: await placeholder("certificates", "#f3efe6", 2000, 1414),
  };
}

const isoDay = (offsetDays: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};

async function main() {
  const { db, pool, url } = connect();
  if (!isLocalUrl(url)) throw new Error("seed-dev only runs against a localhost DATABASE_URL.");
  const reset = process.argv.includes("--reset");
  try {
    await seed(db, reset);
  } finally {
    await pool.end();
  }
}

async function seed(db: ReturnType<typeof connect>["db"], reset: boolean) {
  const [existing] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.events);
  if ((existing?.count ?? 0) > 0 && !reset) {
    throw new Error(
      "The database already has content. Run with --reset to wipe it and seed again.",
    );
  }

  const images = await placeholders();
  await db.transaction(async (tx) => {
    if (reset) {
      await tx.execute(sql`TRUNCATE ${schema.campaignRecipients}, ${schema.campaigns}, ${schema.certificateAttendees}, ${schema.eventCertificates},
        ${schema.galleryImages}, ${schema.events}, ${schema.teamMembers}, ${schema.resources}, ${schema.allowlist},
        ${schema.session}, ${schema.account}, ${schema.verification}, ${schema.user} CASCADE`);
    }

    const passwordHash = await hashPassword(DEV_PASSWORD);
    for (const staff of DEV_ACCOUNTS) {
      const [created] = await tx
        .insert(schema.user)
        .values({ email: staff.email, name: staff.name, role: staff.role, emailVerified: true })
        .returning({ id: schema.user.id });
      await tx.insert(schema.account).values({
        userId: created!.id,
        accountId: created!.id,
        providerId: "credential",
        password: passwordHash,
      });
      await tx.insert(schema.allowlist).values({ email: staff.email, role: staff.role });
    }

    const [workshop, , hackathon] = await tx
      .insert(schema.events)
      .values([
        {
          title: "Intro to Flutter Workshop",
          description:
            "Build your first cross-platform app in an afternoon. Bring a laptop with Flutter installed.",
          date: isoDay(-40),
          time: "2:00 PM – 5:00 PM",
          location: "CS Lab 3, Block C",
          status: "completed",
          color: "blue",
          tags: ["Flutter", "Mobile"],
          imageUrl: images.workshop,
        },
        {
          title: "Cloud Study Jam",
          description:
            "Hands-on labs on Google Cloud, with free credits for everyone who finishes the track.",
          date: isoDay(-12),
          time: "11:00 AM",
          location: "Seminar Hall",
          status: "completed",
          color: "green",
          tags: ["Google Cloud"],
        },
        {
          title: "Campus Build Night",
          description:
            "An overnight build sprint. Form a team of up to four, ship something, demo it at breakfast.",
          date: isoDay(21),
          time: "6:00 PM",
          location: "Main Auditorium",
          status: "upcoming",
          color: "red",
          tags: ["Hackathon", "Teams"],
          imageUrl: images.buildNight,
          registrationUrl: "https://example.com/register",
        },
        {
          title: "Android Talks",
          description: "Short talks from students who shipped apps to the Play Store.",
          date: isoDay(35),
          time: "3:30 PM",
          location: "Room 204",
          status: "upcoming",
          color: "yellow",
          tags: ["Android"],
        },
      ])
      .returning({ id: schema.events.id });

    await tx.insert(schema.teamMembers).values([
      {
        name: "Ayesha Khan",
        position: "Organizer (Lead)",
        bio: "Ayesha leads the chapter and runs the build nights.\n\nShe wants every student to leave an event with something they made.",
        imageUrl: images.lead,
        linkedinUrl: "https://www.linkedin.com/",
        isLead: true,
      },
      {
        name: "Bilal Ahmed",
        position: "Tech Lead",
        department: "Computer Science",
        orderIndex: 1,
        githubUrl: "https://github.com/",
      },
      {
        name: "Sara Malik",
        position: "Design Lead",
        department: "Software Engineering",
        orderIndex: 2,
        imageUrl: images.member,
      },
      {
        name: "Hamza Iqbal",
        position: "Events Lead",
        department: "Electrical Engineering",
        orderIndex: 3,
        email: "hamza@example.com",
      },
      { name: "Former Member", position: "Alumni", orderIndex: 4, active: false },
    ]);

    await tx.insert(schema.galleryImages).values([
      {
        title: "Workshop day",
        altText: "Students working on laptops",
        imageUrl: images.photos[0]!,
        eventId: workshop!.id,
        orderIndex: 0,
      },
      {
        title: "Build night",
        altText: "Teams around a table",
        imageUrl: images.photos[1]!,
        eventId: hackathon!.id,
        orderIndex: 1,
      },
      {
        title: "On campus",
        altText: "A view of campus",
        imageUrl: images.photos[2]!,
        orderIndex: 2,
      },
    ]);

    await tx.insert(schema.resources).values([
      {
        name: "Flutter docs",
        description: "Official guides and API reference.",
        url: "https://docs.flutter.dev",
        category: "Mobile",
        orderIndex: 0,
      },
      {
        name: "Android Basics",
        description: "Google's free Compose course.",
        url: "https://developer.android.com/courses",
        category: "Mobile",
        orderIndex: 1,
      },
      {
        name: "Google Cloud Skills Boost",
        description: "Labs and learning paths.",
        url: "https://www.cloudskillsboost.google",
        category: "Cloud",
        orderIndex: 0,
      },
    ]);

    const [certificate] = await tx
      .insert(schema.eventCertificates)
      .values({ eventId: workshop!.id, templateUrl: images.template })
      .returning({ id: schema.eventCertificates.id });
    await tx.insert(schema.certificateAttendees).values([
      { certificateId: certificate!.id, name: "Test Attendee", email: "attendee@example.com" },
      { certificateId: certificate!.id, name: "Second Attendee", email: "second@example.com" },
    ]);
  });

  console.log("Seeded. With APP_ENV=dev, sign in at /admin/login with:");
  for (const staff of DEV_ACCOUNTS)
    console.log(`  ${staff.email} / ${DEV_PASSWORD} (${staff.role})`);
  console.log("Certificate lookup: Intro to Flutter Workshop + attendee@example.com");
}

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
